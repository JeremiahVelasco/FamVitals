import { createServerComponentClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { createSupabaseServiceClient } from './supabase';

// Server component client (uses cookies)
export const createSupabaseServerComponentClient = () => {
  return createServerComponentClient({ cookies });
};

// Helper function to get current user from server components
export const getCurrentUser = async () => {
  const supabase = createSupabaseServerComponentClient();
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.error('Error getting user:', error);
      return null;
    }
    
    return user;
  } catch (error) {
    console.error('Error in getCurrentUser:', error);
    return null;
  }
};

// Helper function to get user profile
export const getUserProfile = async (userId: string) => {
  const supabase = createSupabaseServiceClient();
  
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
    
  if (error) {
    console.error('Error getting user profile:', error);
    return null;
  }
  
  return profile;
};

// Helper function to check if user owns family
export const checkFamilyOwnership = async (userId: string, familyId: string) => {
  const supabase = createSupabaseServiceClient();
  
  const { data: family, error } = await supabase
    .from('families')
    .select('owner_id')
    .eq('id', familyId)
    .single();
    
  if (error) {
    console.error('Error checking family ownership:', error);
    return false;
  }
  
  return family?.owner_id === userId;
};

// Helper function to check if user is family member
export const checkFamilyMembership = async (userId: string, familyId: string) => {
  const supabase = createSupabaseServiceClient();
  
  // Check if user is owner
  const isOwner = await checkFamilyOwnership(userId, familyId);
  if (isOwner) return true;
  
  // Check if user is a family member
  const { data: member, error } = await supabase
    .from('family_members')
    .select('id')
    .eq('family_id', familyId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();
    
  if (error && error.code !== 'PGRST116') {
    console.error('Error checking family membership:', error);
    return false;
  }
  
  return !!member;
};
