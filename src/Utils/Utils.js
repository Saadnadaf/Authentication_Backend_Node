export const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

export function getOtp(otp){
    return `<!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>OTP</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          margin: 0;
          background-color: #f4f4f9;
        }
    
        .container {
          background-color: #ffffff;
          padding: 30px;
          border-radius: 8px;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
          text-align: center;
        }
    
        .otp {
          font-size: 32px;
          font-weight: bold;
          letter-spacing: 6px;
          color: #007bff;
          margin: 20px 0;
        }
      </style>
    </head>
    <body>
    
      <div class="container">
        <h2>Your OTP code</h2>
        <p class="otp">${otp}</p>
        <p>Please use this code to verify your email address</p>
      </div>
    
    
    </body>
    </html>
    `
}