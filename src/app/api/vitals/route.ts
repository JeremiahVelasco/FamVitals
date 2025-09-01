import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { checkFamilyMembership } from '@/lib/supabase-server';

export async function POST(request: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });

  // Get the user from the auth header
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { 
    family_id,
    vital_type, 
    value_numeric,
    value_json,
    unit, 
    notes, 
    recorded_at 
  } = body;

  if (!family_id || !vital_type || !unit) {
    return NextResponse.json({ 
      error: 'Family ID, vital type, and unit are required' 
    }, { status: 400 });
  }

  // Check if user has access to this family
  const hasAccess = await checkFamilyMembership(user.id, family_id);
  if (!hasAccess) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Validate that either value_numeric or value_json is provided
  if (!value_numeric && !value_json) {
    return NextResponse.json({ 
      error: 'Either numeric value or JSON value must be provided' 
    }, { status: 400 });
  }

  // Log new vital
  const { data: vital, error } = await supabase
    .from('vitals')
    .insert({
      family_id,
      vital_type,
      value_numeric,
      value_json,
      unit,
      notes,
      recorded_at: recorded_at || new Date().toISOString(),
      recorded_by: user.id
    })
    .select(`
      *,
      recorder:recorded_by(id, email, full_name),
      family:family_id(id, name, owner_id)
    `)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // TODO: Trigger notifications
  // This would involve fetching family members and sending notification emails
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/notifications/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        vital_id: vital.id,
        family_id
      })
    });
    
    if (!response.ok) {
      console.error('Failed to send notifications');
    }
  } catch (notificationError) {
    console.error('Error sending notifications:', notificationError);
    // Don't fail the vital creation if notifications fail
  }

  return NextResponse.json({ vital }, { status: 201 });
}
