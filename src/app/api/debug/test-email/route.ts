import { NextRequest, NextResponse } from 'next/server';
import { sendInvitationEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Test data
    const testInvitationData = {
      inviterName: 'Test User',
      familyName: 'Test Family',
      invitationToken: 'test-token-123',
      appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    };

    console.log('Testing email send to:', email);
    const result = await sendInvitationEmail(email, testInvitationData);

    return NextResponse.json({
      success: result.success,
      message: result.success ? 'Test email sent successfully!' : 'Failed to send test email',
      error: result.success ? null : result.error,
      data: result.data
    });

  } catch (error) {
    console.error('Test email error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

