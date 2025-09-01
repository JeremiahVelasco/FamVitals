import { Resend } from 'resend';
import { VitalNotificationData, InvitationEmailData } from './types';

const resend = new Resend(process.env.RESEND_API_KEY);

// For development, use a verified domain or resend's test domain
const FROM_EMAIL = process.env.NODE_ENV === 'production' 
  ? 'FamilyHealth Watch <noreply@familyhealthwatch.com>'
  : 'FamilyHealth Watch <onboarding@resend.dev>';
  
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const sendInvitationEmail = async (memberEmail: string, data: InvitationEmailData) => {
  const { inviterName, familyName, invitationToken, appUrl } = data;
  
  const subject = `${inviterName} invited you to join ${familyName} on FamilyHealth Watch`;
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Family Health Invitation</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px;">💙 FamilyHealth Watch</h1>
        </div>
        
        <div style="background: white; padding: 30px; border: 1px solid #ddd; border-top: none; border-radius: 0 0 10px 10px;">
          <h2 style="color: #333; margin-top: 0;">You've been invited to join ${familyName}!</h2>
          
          <p><strong>${inviterName}</strong> has invited you to join their family health tracking on FamilyHealth Watch.</p>
          
          <p>With FamilyHealth Watch, you can:</p>
          <ul>
            <li>✅ Stay updated on your family's health vitals</li>
            <li>✅ Receive notifications when vitals are logged</li>
            <li>✅ Choose your notification preferences</li>
            <li>✅ Optionally create an account to view history and add notes</li>
          </ul>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${appUrl}/api/invitations/${invitationToken}" 
               style="background: #4F46E5; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
              Accept Invitation
            </a>
          </div>
          
          <p style="font-size: 14px; color: #666;">
            <strong>What happens next?</strong><br>
            When you click the invitation link, you can choose to:
            <br>• Create a full account to view history and contribute
            <br>• Receive notifications only (no account needed)
            <br>• Decline and unsubscribe from all notifications
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="font-size: 12px; color: #888; text-align: center;">
            This invitation was sent by ${inviterName} through FamilyHealth Watch.<br>
            If you don't want to receive these emails, you can unsubscribe using the link above.
          </p>
        </div>
      </body>
    </html>
  `;

  const text = `
${inviterName} invited you to join ${familyName} on FamilyHealth Watch

You've been invited to join their family health tracking. With FamilyHealth Watch, you can stay updated on your family's health vitals and receive notifications when vitals are logged.

Accept your invitation: ${appUrl}/api/invitations/${invitationToken}

What happens next?
When you click the invitation link, you can choose to:
• Create a full account to view history and contribute
• Receive notifications only (no account needed)  
• Decline and unsubscribe from all notifications

This invitation was sent by ${inviterName} through FamilyHealth Watch.
  `;

  try {
    console.log('Attempting to send email to:', memberEmail);
    console.log('From email:', FROM_EMAIL);
    console.log('Resend API key exists:', !!process.env.RESEND_API_KEY);
    
    if (!process.env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY environment variable is not set');
    }

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: [memberEmail],
      subject,
      html,
      text,
    });

    console.log('Email sent successfully:', result);
    return { success: true, data: result };
  } catch (error) {
    console.error('Error sending invitation email:', error);
    console.error('Error details:', JSON.stringify(error, null, 2));
    return { success: false, error };
  }
};

export const sendVitalNotificationEmail = async (
  memberEmail: string,
  data: VitalNotificationData
) => {
  const { vital, family, familyMember, vitalDisplayValue } = data;
  
  const subject = `New ${vital.vital_type.replace('_', ' ')} reading for ${family.name}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Health Update</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 24px;">💙 Health Update</h1>
        </div>
        
        <div style="background: white; padding: 30px; border: 1px solid #ddd; border-top: none; border-radius: 0 0 10px 10px;">
          <h2 style="color: #333; margin-top: 0;">New ${vital.vital_type.replace('_', ' ').toUpperCase()} Reading</h2>
          
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; font-size: 18px;"><strong>Value:</strong> ${vitalDisplayValue}</p>
            <p style="margin: 10px 0 0 0; color: #666;"><strong>Recorded:</strong> ${new Date(vital.recorded_at).toLocaleDateString()} at ${new Date(vital.recorded_at).toLocaleTimeString()}</p>
            ${vital.notes ? `<p style="margin: 10px 0 0 0; color: #666;"><strong>Notes:</strong> ${vital.notes}</p>` : ''}
          </div>
          
          ${familyMember.user_id ? `
          <div style="text-align: center; margin: 30px 0;">
            <a href="${APP_URL}/dashboard" 
               style="background: #4F46E5; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
              View Full History
            </a>
          </div>
          ` : ''}
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="font-size: 12px; color: #888; text-align: center;">
            You're receiving this because you're a member of ${family.name}.<br>
            <a href="${APP_URL}/api/preferences/${familyMember.invitation_token}" style="color: #4F46E5;">Manage notification preferences</a> | 
            <a href="${APP_URL}/api/preferences/${familyMember.invitation_token}?unsubscribe=true" style="color: #666;">Unsubscribe</a>
          </p>
        </div>
      </body>
    </html>
  `;

  const text = `
New ${vital.vital_type.replace('_', ' ').toUpperCase()} Reading

Value: ${vitalDisplayValue}
Recorded: ${new Date(vital.recorded_at).toLocaleString()}
${vital.notes ? `Notes: ${vital.notes}` : ''}

${familyMember.user_id ? `View full history: ${APP_URL}/dashboard` : ''}

You're receiving this because you're a member of ${family.name}.
Manage preferences: ${APP_URL}/api/preferences/${familyMember.invitation_token}
Unsubscribe: ${APP_URL}/api/preferences/${familyMember.invitation_token}?unsubscribe=true
  `;

  try {
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: [memberEmail],
      subject,
      html,
      text,
    });

    return { success: true, data: result };
  } catch (error) {
    console.error('Error sending vital notification email:', error);
    return { success: false, error };
  }
};

export const formatVitalValue = (vital: { vital_type: string; value_numeric: number | null; value_json: any; unit: string }) => {
  if (vital.vital_type === 'blood_pressure' && vital.value_json) {
    return `${vital.value_json.systolic}/${vital.value_json.diastolic} ${vital.unit}`;
  }
  
  return `${vital.value_numeric} ${vital.unit}`;
};
