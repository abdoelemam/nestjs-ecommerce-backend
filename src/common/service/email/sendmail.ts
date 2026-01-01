import nodemailer from "nodemailer";
import Mail from "nodemailer/lib/mailer";


export const sendmail = async (mailoptions: Mail.Options) => {

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        throw new Error("Email credentials not configured. Please set EMAIL_USER and EMAIL_PASS in .env file");
    }

    console.log("Attempting to send email from:", process.env.EMAIL_USER, "to:", mailoptions.to);

    const transporter = nodemailer.createTransport({
        service: "gmail",
        port: 465,
        secure: true,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
        tls: {
            rejectUnauthorized: false,
        },
    });

    try {
        const info = await transporter.sendMail({
            from: '"Ecommerce app" <' + process.env.EMAIL_USER + '>',
            to: mailoptions.to,
            ...mailoptions,
        });

        console.log("✅ Email sent successfully! Message ID:", info.messageId);
        return info;
    } catch (err) {
        console.error("❌ Error sending email:", err);
        throw new Error(`Failed to send email: ${err.message}`);
    }

}

export const generateOTP = (length: number): string => {
    let otp = "";
    for (let i = 0; i < length; i++) {
        otp += Math.floor(Math.random() * 10).toString();
    }
    return otp;
}