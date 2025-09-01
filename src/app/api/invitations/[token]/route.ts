import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/lib/supabase';
import { redirect } from 'next/navigation';

export async function GET(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  const supabase = createSupabaseServiceClient();
  const token = params.token;

  try {
    // Find family member by invitation token
    const { data: member, error } = await supabase
      .from('family_members')
      .select(`
        *,
        family:family_id(id, name, owner_id)
      `)
      .eq('invitation_token', token)
      .eq('status', 'invited')
      .single();

    if (error || !member) {
      // Redirect to a "invitation not found" page
      return redirect(`${process.env.NEXT_PUBLIC_APP_URL}/?error=invalid_invitation`);
    }

    // Redirect to invitation acceptance page with token
    return redirect(`${process.env.NEXT_PUBLIC_APP_URL}/accept-invitation?token=${token}`);

  } catch (error) {
    console.error('Error processing invitation:', error);
    return redirect(`${process.env.NEXT_PUBLIC_APP_URL}/?error=invitation_error`);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  const supabase = createSupabaseServiceClient();
  const token = params.token;
  const body = await request.json();
  
  const { 
    action, // 'accept' or 'decline'
    account_type = 'notification_only', // 'full' or 'notification_only'
    notification_preferences,
    email,
    password,
    full_name
  } = body;

  try {
    // Find family member by invitation token
    const { data: member, error: memberError } = await supabase
      .from('family_members')
      .select(`
        *,
        family:family_id(id, name, owner_id)
      `)
      .eq('invitation_token', token)
      .eq('status', 'invited')
      .single();

    if (memberError || !member) {
      return NextResponse.json({ error: 'Invalid or expired invitation' }, { status: 404 });
    }

    if (action === 'decline') {
      // Update member status to unsubscribed
      const { error: updateError } = await supabase
        .from('family_members')
        .update({
          status: 'unsubscribed',
          notification_preferences: { enabled: false },
          updated_at: new Date().toISOString()
        })
        .eq('id', member.id);

      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
      }

      return NextResponse.json({ 
        message: 'Invitation declined. You will not receive further notifications.' 
      });
    }

    if (action === 'accept') {
      let userId = null;

      // If they want a full account, create user
      if (account_type === 'full' && email && password && full_name) {
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email,
          password,
          user_metadata: { full_name },
          email_confirm: true
        });

        if (authError) {
          return NextResponse.json({ error: authError.message }, { status: 400 });
        }

        userId = authData.user.id;

        // Create profile
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            email,
            full_name
          });

        if (profileError && profileError.code !== '23505') {
          console.error('Error creating profile:', profileError);
        }
      }

      // Update family member status
      const { error: updateError } = await supabase
        .from('family_members')
        .update({
          status: 'active',
          user_id: userId,
          notification_preferences: notification_preferences || {
            enabled: true,
            frequency: 'immediate',
            types: ['all']
          },
          updated_at: new Date().toISOString()
        })
        .eq('id', member.id);

      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
      }

      return NextResponse.json({ 
        message: 'Invitation accepted successfully!',
        account_type,
        has_account: account_type === 'full'
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

  } catch (error) {
    console.error('Error processing invitation:', error);
    return NextResponse.json({ 
      error: 'An unexpected error occurred' 
    }, { status: 500 });
  }
}