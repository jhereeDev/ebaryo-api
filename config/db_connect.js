const mongoose = require('mongoose');

// Mongoose 6 defaulted strictQuery to true; v7+ default is false. Keep the old filtering behaviour.
mongoose.set('strictQuery', true);

const dbConnect = () => {
	if (mongoose.connection.releaseState > 1) {
		return;
	}

	mongoose
		.connect(process.env.MONGO_URI)
		.then((con) => console.log('Connected to database'));
};

module.exports = dbConnect;
