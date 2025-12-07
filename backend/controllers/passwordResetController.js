// controllers/passwordResetController.js
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { transporter } from '../config/emailConfig.js';

// In-memory store for reset codes (for production, use Redis or database)
const resetCodes = new Map();

// Generate 6-digit code
const generateResetCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Request password reset - sends email with code
export const requestPasswordReset = async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    
    if (!user) {
      // Don't reveal that user doesn't exist (security best practice)
      return res.status(200).json({ 
        message: 'If an account exists with this email, a reset code will be sent.' 
      });
    }

    // Generate reset code
    const resetCode = generateResetCode();
    
    // Store code with expiration (15 minutes)
    resetCodes.set(email.toLowerCase(), {
      code: resetCode,
      userId: user._id.toString(),
      expiresAt: Date.now() + 15 * 60 * 1000, // 15 minutes
      attempts: 0
    });

    // Send email with reset code
    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Investment Platform'}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Password Reset Code',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #3B82F6; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
            .content { background-color: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 5px 5px; }
            .code-box { background-color: #e3f2fd; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 20px 0; border-radius: 5px; color: #1976d2; }
            .warning { background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 15px 0; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Password Reset Request</h1>
            </div>
            <div class="content">
              <h2>Hello ${user.name},</h2>
              <p>We received a request to reset your password. Use the code below to proceed:</p>
              
              <div class="code-box">
                ${resetCode}
              </div>

              <p>This code will expire in <strong>15 minutes</strong>.</p>

              <div class="warning">
                <p><strong>⚠️ Security Notice:</strong></p>
                <p>If you didn't request this password reset, please ignore this email and your password will remain unchanged.</p>
              </div>

              <p>For security reasons, never share this code with anyone.</p>

              <p>Best regards,<br/>The Investment Platform Team</p>
            </div>
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `Hello ${user.name},\n\nYour password reset code is: ${resetCode}\n\nThis code expires in 15 minutes.\n\nIf you didn't request this, please ignore this email.`
    };

    await transporter.sendMail(mailOptions);

    console.log(`✅ Password reset code sent to ${email}`);
    
    res.status(200).json({ 
      message: 'Reset code sent to your email. Please check your inbox.',
      email: email // Return email for UI convenience
    });

  } catch (error) {
    console.error('❌ Error sending reset code:', error);
    res.status(500).json({ 
      message: 'Failed to send reset code. Please try again later.',
      error: error.message 
    });
  }
};

// Verify reset code
export const verifyResetCode = async (req, res) => {
  const { email, code } = req.body;

  try {
    if (!email || !code) {
      return res.status(400).json({ message: 'Email and code are required' });
    }

    const resetData = resetCodes.get(email.toLowerCase());

    if (!resetData) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    // Check expiration
    if (Date.now() > resetData.expiresAt) {
      resetCodes.delete(email.toLowerCase());
      return res.status(400).json({ message: 'Reset code has expired. Please request a new one.' });
    }

    // Check attempts (max 5)
    if (resetData.attempts >= 5) {
      resetCodes.delete(email.toLowerCase());
      return res.status(429).json({ message: 'Too many failed attempts. Please request a new code.' });
    }

    // Verify code
    if (resetData.code !== code.trim()) {
      resetData.attempts += 1;
      return res.status(400).json({ 
        message: 'Invalid code. Please try again.',
        attemptsRemaining: 5 - resetData.attempts
      });
    }

    // Code is valid - generate a temporary token for password reset
    const resetToken = crypto.randomBytes(32).toString('hex');
    
    // Update reset data with token
    resetData.resetToken = resetToken;
    resetData.tokenExpiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes for password reset

    res.status(200).json({ 
      message: 'Code verified successfully',
      resetToken,
      email
    });

  } catch (error) {
    console.error('❌ Error verifying reset code:', error);
    res.status(500).json({ 
      message: 'Failed to verify code',
      error: error.message 
    });
  }
};

// Reset password with verified token
export const resetPassword = async (req, res) => {
  const { email, resetToken, newPassword } = req.body;

  try {
    if (!email || !resetToken || !newPassword) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Validate password strength
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const resetData = resetCodes.get(email.toLowerCase());

    if (!resetData || resetData.resetToken !== resetToken) {
      return res.status(400).json({ message: 'Invalid or expired reset session' });
    }

    // Check token expiration
    if (Date.now() > resetData.tokenExpiresAt) {
      resetCodes.delete(email.toLowerCase());
      return res.status(400).json({ message: 'Reset session has expired. Please start over.' });
    }

    // Find user and update password
    const user = await User.findById(resetData.userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    // Clean up reset data
    resetCodes.delete(email.toLowerCase());

    // Send confirmation email
    const confirmationMail = {
      from: `"${process.env.APP_NAME || 'Investment Platform'}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Password Changed Successfully',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #10B981; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
            .content { background-color: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 5px 5px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✓ Password Changed</h1>
            </div>
            <div class="content">
              <h2>Hello ${user.name},</h2>
              <p>Your password has been changed successfully.</p>
              <p>If you did not make this change, please contact us immediately.</p>
              <p>Best regards,<br/>The Investment Platform Team</p>
            </div>
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `Hello ${user.name},\n\nYour password has been changed successfully.\n\nIf you did not make this change, please contact us immediately.`
    };

    await transporter.sendMail(confirmationMail);

    console.log(`✅ Password reset successful for ${email}`);

    res.status(200).json({ 
      message: 'Password reset successful. You can now login with your new password.' 
    });

  } catch (error) {
    console.error('❌ Error resetting password:', error);
    res.status(500).json({ 
      message: 'Failed to reset password',
      error: error.message 
    });
  }
};

// Clean up expired codes (run periodically)
export const cleanupExpiredCodes = () => {
  const now = Date.now();
  for (const [email, data] of resetCodes.entries()) {
    if (now > data.expiresAt) {
      resetCodes.delete(email);
    }
  }
};

// Run cleanup every 5 minutes
setInterval(cleanupExpiredCodes, 5 * 60 * 1000);