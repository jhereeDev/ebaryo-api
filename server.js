const dotenv = require('dotenv')
const dbConnect = require('./config/db_connect')
const express = require('express');
const cors = require('cors');
const path = require('path')
const { createServer } = require('http');
const { makeExecutableSchema } = require('@graphql-tools/schema');
const { loadFilesSync } = require('@graphql-tools/load-files')
const { SubscriptionServer } = require('subscriptions-transport-ws');
const { execute, subscribe } = require('graphql');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express4');
const graphqlUploadExpress = require('graphql-upload/graphqlUploadExpress.js');
const { ApolloServerPluginLandingPageLocalDefault,
    ApolloServerPluginLandingPageProductionDefault
} = require('@apollo/server/plugin/landingPage/default');

const GRAPHQL_PATH = '/graphql';

(async function () {
    dotenv.config();
    const app = express();
    const httpServer = createServer(app)

    const typeDefs = loadFilesSync(path.join(__dirname, '**/*.graphql'))
    const resolvers = loadFilesSync(path.join(__dirname, '**/*.resolvers.js'))

    const schema = makeExecutableSchema({
        typeDefs,
        resolvers,
    })

    const subscriptionServer = SubscriptionServer.create(
        { schema, execute, subscribe },
        { server: httpServer, path: GRAPHQL_PATH }
    );

    const server = new ApolloServer({
        schema,
        plugins: [
            // Install a landing page plugin based on NODE_ENV
            process.env.NODE_ENV === 'production'
            ? ApolloServerPluginLandingPageProductionDefault({
                graphRef: "my-graph-id@my-graph-variant",
                footer: false,
            })
            : ApolloServerPluginLandingPageLocalDefault({ footer: false }),
            {
                async serverWillStart() {
                    return {
                        async drainServer() {
                            subscriptionServer.close()
                        }
                    };
                }
            }
        ]
    })

    await server.start();
    // apollo-server-express v3 served this health check; @apollo/server does not.
    app.get('/.well-known/apollo/server-health', (req, res) => res.json({ status: 'pass' }))
    app.use(graphqlUploadExpress())
    // Same defaults apollo-server-express v3 applyMiddleware used: cors() and a JSON body parser.
    app.use(GRAPHQL_PATH, cors(), express.json(), expressMiddleware(server))

    dbConnect();
    const PORT = 5000;
    httpServer.listen(process.env.PORT || PORT, () => {
        console.log(`🚀 Server ready at http://localhost:${process.env.PORT}${GRAPHQL_PATH}`);
    })
})();
