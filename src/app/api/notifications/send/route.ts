import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/lib/supabase';
import { sendVitalNotificationEmail, formatVitalValue } from '@/lib/email';

export async function POST(request: NextRequest) {
  const supabase = createSupabaseServiceClient();

  const body = await request.json();
  const { vital_id, family_id } = body;

  if (!vital_id || !family_id) {
    return NextResponse.json({ 
      error: 'vital_id and family_id are required' 
    }, { status: 400 });
  }

  try {
    // Get vital information with related data
    const { data: vital, error: vitalError } = await supabase
      .from('vitals')
      .select(`
        *,
        recorder:recorded_by(id, email, full_name),
        family:family_id(id, name, owner_id)
      `)
      .eq('id', vital_id)
      .single();

    if (vitalError || !vital) {
      return NextResponse.json({ error: 'Vital not found' }, { status: 404 });
    }

    // Get family members with active notification preferences
    const { data: members, error: membersError } = await supabase
      .from('family_members')
      .select('*')
      .eq('family_id', family_id)
      .in('status', ['active', 'invited'])
      .neq('email', vital.recorder.email); // Don't notify the person who logged the vital

    if (membersError) {
      console.error('Error fetching family members:', membersError);
      return NextResponse.json({ error: membersError.message }, { status: 500 });
    }

    if (!members || members.length === 0) {
      return NextResponse.json({ 
        message: 'No family members to notify',
        notifications_sent: 0 
      });
    }

    // Filter members based on notification preferences
    const membersToNotify = members.filter(member => {
      const prefs = member.notification_preferences;
      
      // Check if notifications are enabled
      if (!prefs?.enabled) return false;
      
      // Check if they want this type of vital
      if (prefs.types && prefs.types.length > 0 && !prefs.types.includes('all')) {
        return prefs.types.includes(vital.vital_type);
      }
      
      return true;
    });

    // Send notification emails
    const notifications = [];
    const vitalDisplayValue = formatVitalValue(vital);

    for (const member of membersToNotify) {
      try {
        const notificationData = {
          vital,
          family: vital.family,
          familyMember: member,
          vitalDisplayValue
        };

        const result = await sendVitalNotificationEmail(member.email, notificationData);
        
        notifications.push({
          member_id: member.id,
          email: member.email,
          status: result.success ? 'sent' : 'failed',
          error: result.success ? null : result.error,
          sent_at: new Date().toISOString()
        });
      } catch (emailError) {
        console.error(`Error sending email to ${member.email}:`, emailError);
        notifications.push({
          member_id: member.id,
          email: member.email,
          status: 'failed',
          error: emailError,
          sent_at: new Date().toISOString()
        });
      }
    }

    const successCount = notifications.filter(n => n.status === 'sent').length;
    const failedCount = notifications.filter(n => n.status === 'failed').length;

    return NextResponse.json({ 
      message: `Notifications processed: ${successCount} sent, ${failedCount} failed`,
      notifications_sent: successCount,
      notifications_failed: failedCount,
      notifications 
    });

  } catch (error) {
    console.error('Error in notification send:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}