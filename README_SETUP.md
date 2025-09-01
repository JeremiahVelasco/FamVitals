# FamilyHealth Watch - Setup Guide

A Next.js application for family health tracking with automated notifications.

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- Resend account (for email notifications)

### 1. Environment Setup

Copy the environment example file and configure your variables:

```bash
cp env.example .env.local
```

Configure the following variables in `.env.local`:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Email Configuration (Resend)
RESEND_API_KEY=your_resend_api_key

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret_here
```

### 2. Supabase Database Setup

Run the following SQL in your Supabase SQL editor:

```sql
-- Enable RLS and create tables
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Families table
CREATE TABLE public.families (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  owner_id UUID REFERENCES public.profiles(id) NOT NULL,
  name TEXT NOT NULL DEFAULT 'My Family',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Family members table
CREATE TABLE public.family_members (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  user_id UUID REFERENCES public.profiles(id) NULL,
  notification_preferences JSONB DEFAULT '{"enabled": true, "frequency": "immediate", "types": ["all"]}',
  status TEXT DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'unsubscribed')),
  invitation_token UUID DEFAULT uuid_generate_v4(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(family_id, email)
);

-- Vitals table
CREATE TABLE public.vitals (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  vital_type TEXT NOT NULL,
  value_numeric DECIMAL(10,2),
  value_json JSONB,
  unit TEXT NOT NULL,
  notes TEXT,
  recorded_by UUID REFERENCES public.profiles(id) NOT NULL,
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Row Level Security (RLS) policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitals ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Families policies
CREATE POLICY "Users can view own families" ON public.families FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can manage own families" ON public.families FOR ALL USING (auth.uid() = owner_id);

-- Family members policies
CREATE POLICY "Family access for members" ON public.family_members FOR SELECT
USING (
  auth.uid() = (SELECT owner_id FROM public.families WHERE id = family_id) OR
  auth.uid() = user_id
);

CREATE POLICY "Family owner can manage members" ON public.family_members FOR ALL
USING (auth.uid() = (SELECT owner_id FROM public.families WHERE id = family_id));

-- Vitals policies
CREATE POLICY "Family access for vitals" ON public.vitals FOR SELECT
USING (
  auth.uid() = (SELECT owner_id FROM public.families WHERE id = family_id) OR
  auth.uid() IN (SELECT user_id FROM public.family_members WHERE family_id = vitals.family_id AND user_id IS NOT NULL)
);

CREATE POLICY "Family members can insert vitals" ON public.vitals FOR INSERT
WITH CHECK (
  auth.uid() = (SELECT owner_id FROM public.families WHERE id = family_id) OR
  auth.uid() IN (SELECT user_id FROM public.family_members WHERE family_id = vitals.family_id AND user_id IS NOT NULL)
);
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

## 📋 Features Implemented

### ✅ Core Features

- [x] User authentication (Supabase Auth)
- [x] Family creation and management
- [x] Family member invitations
- [x] Vital logging (Blood Pressure, Heart Rate, Weight, Temperature, etc.)
- [x] Email notifications via Resend
- [x] Health history and filtering
- [x] Responsive design
- [x] Row Level Security (RLS)

### ✅ Pages & Components

- [x] Landing page
- [x] Authentication (Login/Signup)
- [x] Dashboard with overview
- [x] Vital logging form
- [x] Family management
- [x] Health history
- [x] Navigation and layout

### ✅ API Routes

- [x] `/api/families` - Family CRUD operations
- [x] `/api/families/[id]/members` - Family member management
- [x] `/api/vitals` - Vital logging
- [x] `/api/vitals/[familyId]` - Fetch family vitals
- [x] `/api/notifications/send` - Email notifications
- [x] `/api/auth/callback` - Authentication callback

## 🔧 Configuration

### Supabase Setup

1. Create a new Supabase project
2. Copy your project URL and anon key
3. Run the SQL schema provided above
4. Configure RLS policies
5. Enable email authentication

### Resend Setup

1. Create a Resend account
2. Verify your domain (for production)
3. Get your API key
4. Update email templates as needed

### Authentication Flow

The app uses Supabase Auth with:

- Email/password authentication
- Automatic profile creation
- Protected routes via middleware
- Row Level Security

## 🚀 Deployment

### Vercel (Recommended)

1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy

### Environment Variables for Production

```bash
NEXT_PUBLIC_SUPABASE_URL=your_production_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_production_service_role_key
RESEND_API_KEY=your_resend_api_key
NEXT_PUBLIC_APP_URL=https://your-domain.com
NEXTAUTH_SECRET=your_secure_secret
```

## 📁 Project Structure

```
familyhealth-watch/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # Authentication pages
│   │   ├── (dashboard)/       # Protected dashboard pages
│   │   ├── api/               # API routes
│   │   └── globals.css        # Global styles
│   ├── components/            # React components
│   │   ├── Dashboard.tsx
│   │   ├── Navigation.tsx
│   │   ├── VitalForm.tsx
│   │   ├── FamilyMemberList.tsx
│   │   └── VitalHistory.tsx
│   └── lib/                   # Utilities and configurations
│       ├── types.ts           # TypeScript interfaces
│       ├── supabase.ts        # Supabase client
│       ├── supabase-server.ts # Server-side helpers
│       └── email.ts           # Email templates
├── public/                    # Static assets
├── package.json
└── README.md
```

## 🎯 Next Steps

### Immediate Improvements

1. Add invitation email functionality
2. Implement notification preferences management
3. Add data visualization/charts
4. Create mobile-responsive design improvements
5. Add error boundary components

### Future Features

1. Mobile app (React Native)
2. Threshold-based alerts
3. Data export functionality
4. Advanced analytics
5. Integration with health devices
6. Multi-language support

## 🐛 Troubleshooting

### Common Issues

1. **Database connection errors**: Check Supabase credentials
2. **Authentication issues**: Verify RLS policies are correctly set
3. **Email not sending**: Check Resend API key and domain verification
4. **Build errors**: Ensure all environment variables are set

### Support

For issues and questions:

1. Check the console for error messages
2. Verify environment variables
3. Check Supabase logs
4. Review network requests in browser dev tools

## 📄 License

This project is for educational/portfolio purposes.
