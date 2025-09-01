import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { checkFamilyMembership } from '@/lib/supabase-server';

export async function GET(
  request: NextRequest,
  { params }: { params: { familyId: string } }
) {
  const supabase = createRouteHandlerClient({ cookies });

  // Get the user from the auth header
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const familyId = params.familyId;
  const { searchParams } = new URL(request.url);
  
  // Get filtering parameters
  const vitalType = searchParams.get('type');
  const fromDate = searchParams.get('from');
  const toDate = searchParams.get('to');
  const limit = parseInt(searchParams.get('limit') || '100');

  // Check if user has access to this family
  const hasAccess = await checkFamilyMembership(user.id, familyId);
  if (!hasAccess) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    // Build query
    let query = supabase
      .from('vitals')
      .select(`
        *,
        recorder:recorded_by(id, email, full_name)
      `)
      .eq('family_id', familyId)
      .order('recorded_at', { ascending: false })
      .limit(limit);

    // Apply filters
    if (vitalType) {
      query = query.eq('vital_type', vitalType);
    }
    
    if (fromDate) {
      query = query.gte('recorded_at', fromDate);
    }
    
    if (toDate) {
      query = query.lte('recorded_at', toDate);
    }

    const { data: vitals, error } = await query;

    if (error) {
      console.error('Error fetching vitals:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ 
      vitals: vitals || [],
      count: vitals?.length || 0
    });

  } catch (error) {
    console.error('Unexpected error fetching vitals:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}