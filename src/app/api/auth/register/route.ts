import { connectDB } from "@/lib/db";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req:NextRequest) {
    try {
        const {name,email,password} = await req.json()
        await connectDB()
        const exists = await User.findOne({email})
        if(exists){
            return NextResponse.json(
                {message:"User already exists!"},
                {status:400}
            )
        }
        if (name.trim().length < 3) {
            return NextResponse.json(
                { message: "Name must be at least 3 characters long" },
                { status: 400 }
            );
        }
        if(password.length < 8){
            return NextResponse.json(
                {message:"Password must contain at least 8 letters"},
                {status:400}
            )
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        const user = await User.create({
            name,email,password:hashedPassword
        })
        return NextResponse.json(
            user,
            {status:201}
        )
    } catch (error) {
         return NextResponse.json(
                {message:`Registration Error : ${error}`},
                {status:500}
            )
    }
}