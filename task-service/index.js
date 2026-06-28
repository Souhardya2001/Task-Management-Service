const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const amqp = require('amqplib');
const app = express();
const port = 3001;
app.use(bodyParser.json());

mongoose.connect('mongodb://mongo:27017/tasks')
.then(()=>{console.log('Connected to MongoDB')})
.catch((err)=>{console.error("MongoDB connection error:", err)});

const TaskSchema = new mongoose.Schema({
    title: String,
    description: String,
    userId: String,
    createdAt: {
        type: Date,
        default: Date.now
        
    }
});

const Task = mongoose.model('Task', TaskSchema);

let channel, connection;
async function connectRabbitMQWithRetry(retries = 5, delay = 5000) {
    while(retries){
        try{
            connection = await amqp.connect("amqp://rabbitmq");
            channel = await connection.createChannel();
            await channel.assertQueue("task_created");
            console.log("Connected to RabbitMQ");
            return;
        }catch(error){
            console.error("RabbitMQ connection error:",error.message);
            retries--;
            console.error(`Retries left: ${retries}. Retrying in ${delay/1000} seconds...`);
            await new Promise(res => setTimeout(res, delay));
        }
    }
}

app.post('/tasks', async (req, res) => {
    const { title, description, userId } = req.body;
    try{
    const task = new Task({ title, description, userId });
    await task.save();

    const message = {taskid: task._id, userId, title};
    if(!channel){
        return res.status(503).json({error: 'Service Unavailable. RabbitMQ connection not established.'});
    }
    channel.sendToQueue("task_created", Buffer.from(
        JSON.stringify(message)
    ));
    res.status(201).send(task);
    } catch(error){
        console.error("Error saving:", error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});
app.get('/tasks', async (req, res) => {
    const tasks = await Task.find();
    res.json(tasks);
});
app.get('/',(req,res)=>{
    res.send('Task Service is running');
})
app.listen(port,()=>{
    console.log(`Task Service is running on port ${port}`);
    connectRabbitMQWithRetry();
})