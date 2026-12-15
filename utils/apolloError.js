const { GraphQLError } = require('graphql');

// Drop-in for apollo-server v3's ApolloError, which @apollo/server no longer exports.
// Keeps the same (message, code, extensions) signature; a missing code is reported
// as INTERNAL_SERVER_ERROR by Apollo Server, as it was in v3.
class ApolloError extends GraphQLError {
    constructor(message, code, extensions) {
        super(message, { extensions: code ? { ...extensions, code } : { ...extensions } });
        Object.defineProperty(this, 'name', { value: 'ApolloError' });
    }
}

module.exports = { ApolloError };
