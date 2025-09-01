import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { checkFamilyOwnership } from '@/lib/supabase-server';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createRouteHandlerClient({ cookies });
  const familyId = params.id;

  // Get the user from the auth header
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Check if user owns this family
  const isOwner = await checkFamilyOwnership(user.id, familyId);
  if (!isOwner) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Get family members
  const { data: members, error } = await supabase
    .from('family_members')
    .select(`
      *,
      user:user_id(id, email, full_name)
    `)
    .eq('family_id', familyId)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ members });
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createRouteHandlerClient({ cookies });
  const familyId = params.id;

  // Get the user from the auth header
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Check if user owns this family
  const isOwner = await checkFamilyOwnership(user.id, familyId);
  if (!isOwner) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  const { email, name, notification_preferences } = body;

  if (!email || !name) {
    return NextResponse.json({ error: 'Email and name are required' }, { status: 400 });
  }

  // Check if member already exists
  const { data: existingMember } = await supabase
    .from('family_members')
    .select('id')
    .eq('family_id', familyId)
    .eq('email', email.toLowerCase())
    .single();

  if (existingMember) {
    return NextResponse.json({ error: 'Family member already exists' }, { status: 409 });
  }

  // Create new family member
  const { data: member, error } = await supabase
    .from('family_members')
    .insert({
      family_id: familyId,
      email: email.toLowerCase(),
      name: name.trim(),
      notification_preferences: notification_preferences || {
        enabled: true,
        frequency: 'immediate',
        types: ['all']
      },
      status: 'invited'
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Send invitation email
  try {
    // Get family info and inviter details for email
    const { data: family } = await supabase
      .from('families')
      .select(`
        name,
        profiles!families_owner_id_fkey(full_name, email)
      `)
      .eq('id', familyId)
      .single();

    if (family && family.profiles && Array.isArray(family.profiles) && family.profiles.length > 0) {
      const { sendInvitationEmail } = await import('@/lib/email');
      const owner = family.profiles[0];
      
      const invitationData = {
        inviterName: owner.full_name || owner.email.split('@')[0],
        familyName: family.name,
        invitationToken: member.invitation_token,
        appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      };

      const emailResult = await sendInvitationEmail(member.email, invitationData);
      
      if (!emailResult.success) {
        console.error('Failed to send invitation email:', emailResult.error);
        // Don't fail the member creation if email fails
      }
    }
  } catch (emailError) {
    console.error('Error sending invitation email:', emailError);
    // Don't fail the member creation if email fails
  }

  return NextResponse.json({ member }, { status: 201 });
}