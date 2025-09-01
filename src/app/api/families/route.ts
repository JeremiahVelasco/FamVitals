import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });

  // Get the user from the auth header
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Return user's families with member counts
  const { data: families, error } = await supabase
    .from('families')
    .select(`
      *,
      family_members(count)
    `)
    .eq('owner_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ families });
}

export async function POST(request: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });

  // Get the user from the auth header
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { name } = body;

  if (!name || name.trim().length === 0) {
    return NextResponse.json({ error: 'Family name is required' }, { status: 400 });
  }

  // Ensure user profile exists
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    // Create profile if it doesn't exist
    const { error: createProfileError } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        email: user.email!,
        full_name: user.user_metadata?.full_name || user.email!.split('@')[0]
      });

    if (createProfileError) {
      return NextResponse.json({ error: 'Failed to create user profile' }, { status: 500 });
    }
  }

  // Create new family
  const { data: family, error } = await supabase
    .from('families')
    .insert({
      name: name.trim(),
      owner_id: user.id
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ family }, { status: 201 });
}
