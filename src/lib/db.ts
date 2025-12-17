import { connect } from "mongoose"

const mongoURL = process.env.MONGO_URI

if(!mongoURL) throw new Error('Mongo DB URL is not defined')


let cached = global.mongoose

if(!cached){
    cached = global.mongoose = {conn : null, promise : null}
}

export const connectDB = async ()=>{
    if(cached.conn) return cached.conn

    if(!cached.promise){
        cached.promise = connect(mongoURL).then((c)=>c.connection)
    }

    try {
        cached.conn = await cached.promise
    } catch (error) {
        throw error
    }

    return cached.conn
}