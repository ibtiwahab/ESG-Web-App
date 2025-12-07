// config/emailConfig.js - Email Configuration for Nodemailer
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create reusable transporter object using SMTP transport
export const transporter = nodemailer.createTransport({
  service: 'gmail', // You can use other services like 'outlook', 'yahoo', etc.
  auth: {
    user: process.env.SMTP_USER, // Your email address
    pass: process.env.SMTP_PASS, // Your email password or app-specific password
  },
  // Optional: Add these for better reliability
  pool: true,
  maxConnections: 5,
  maxMessages: 100,
});

// Verify connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Email configuration error:', error.message); // FIXED: Added .message
  } else {
    console.log('✅ Email server is ready to send messages');
  }
});

// Helper function to send interest notification emails
export const sendInterestEmails = async (investorInfo, businessInfo, message) => {
  try {
    // Email to investor (confirmation)
    const investorMail = {
      from: `"${process.env.APP_NAME || 'Investment Platform'}" <${process.env.SMTP_USER}>`,
      to: investorInfo.email,
      subject: `You expressed interest in ${businessInfo.title}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #3B82F6; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
            .content { background-color: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 5px 5px; }
            .button { display: inline-block; padding: 12px 24px; background-color: #3B82F6; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
            .info-box { background-color: #e3f2fd; padding: 15px; border-left: 4px solid #3B82F6; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Interest Confirmation</h1>
            </div>
            <div class="content">
              <h2>Hello ${investorInfo.name},</h2>
              <p>Thank you for expressing interest in <strong>${businessInfo.title}</strong>!</p>
              
              <div class="info-box">
                <p><strong>What happens next?</strong></p>
                <p>The business owner has been notified of your interest and will review your profile. They will reach out to you directly via email if they would like to discuss potential investment opportunities.</p>
              </div>

              <p><strong>Business Details:</strong></p>
              <ul>
                <li><strong>Business Name:</strong> ${businessInfo.title}</li>
                <li><strong>Industry:</strong> ${businessInfo.industry || 'Not specified'}</li>
                <li><strong>Contact:</strong> ${businessInfo.contactName}</li>
              </ul>

              ${message ? `<p><strong>Your Message:</strong><br/>${message}</p>` : ''}

              <p>You can track this and other interests in your investor dashboard.</p>
              
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/investor/dashboard" class="button">View Dashboard</a>

              <p>Best regards,<br/>The Investment Platform Team</p>
            </div>
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `Hi ${investorInfo.name},\n\nYou expressed interest in ${businessInfo.title}. The business owner will reach out soon.\n\nThank you for using our platform.`
    };

    // Email to business owner (notification)
    const ownerMail = {
      from: `"${process.env.APP_NAME || 'Investment Platform'}" <${process.env.SMTP_USER}>`,
      to: businessInfo.contactEmail,
      subject: `🎉 New Investment Interest: ${investorInfo.name} is interested in ${businessInfo.title}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #10B981; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
            .content { background-color: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 5px 5px; }
            .button { display: inline-block; padding: 12px 24px; background-color: #10B981; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .investor-info { background-color: #d1fae5; padding: 20px; border-left: 4px solid #10B981; margin: 15px 0; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
            .highlight { color: #10B981; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Great News!</h1>
              <p style="margin: 0;">You have a new investment inquiry</p>
            </div>
            <div class="content">
              <h2>Hello ${businessInfo.contactName},</h2>
              <p><span class="highlight">${investorInfo.name}</span> has expressed interest in your business: <strong>${businessInfo.title}</strong>!</p>
              
              <div class="investor-info">
                <h3>Investor Details:</h3>
                <ul style="margin: 10px 0; padding-left: 20px;">
                  <li><strong>Name:</strong> ${investorInfo.name}</li>
                  <li><strong>Email:</strong> ${investorInfo.email}</li>
                  ${message ? `<li><strong>Message:</strong> ${message}</li>` : '<li><strong>Message:</strong> No message provided</li>'}
                </ul>
              </div>

              <p><strong>Recommended Next Steps:</strong></p>
              <ol>
                <li>Review the investor's inquiry and message</li>
                <li>Respond promptly to maintain investor interest</li>
                <li>Schedule a meeting to discuss investment opportunities</li>
                <li>Prepare your pitch and business documents</li>
              </ol>

              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/posts/${businessInfo.id}" class="button">View Your Business Post</a>

              <p style="margin-top: 30px;">We recommend responding to ${investorInfo.name} within 24-48 hours to maximize your chances of securing investment.</p>

              <p>Best regards,<br/>The Investment Platform Team</p>
            </div>
            <div class="footer">
              <p>This is an automated notification. Please respond directly to the investor's email.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `Hello ${businessInfo.contactName},\n\n${investorInfo.name} has shown interest in your business: ${businessInfo.title}.\n\nInvestor Details:\n- Name: ${investorInfo.name}\n- Email: ${investorInfo.email}\n${message ? `- Message: ${message}` : '- No message provided'}\n\nPlease reach out to discuss potential investment opportunities.\n\nView your business post: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/posts/${businessInfo.id}`
    };

    // Send both emails
    await Promise.all([
      transporter.sendMail(investorMail),
      transporter.sendMail(ownerMail)
    ]);

    console.log('✅ Interest notification emails sent successfully');
    return { success: true };
  } catch (error) {
    console.error('❌ Error sending interest emails:', error.message); // FIXED: Added .message
    return { success: false, error: error.message }; // FIXED: Return error.message instead of error object
  }
};

export default transporter;