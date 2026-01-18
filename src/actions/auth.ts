'use server';

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import {
  signUpSchema,
  signInSchema,
  resetPasswordSchema,
  newPasswordSchema,
} from '@/lib/validators';
import { ActionResult, withErrorHandling } from '@/lib/errors';

export async function signUp(formData: FormData): Promise<ActionResult> {
  return withErrorHandling(async () => {
    const supabase = await createClient();

    const data = {
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      username: formData.get('username') as string,
    };

    // Validate input
    const validated = signUpSchema.parse(data);

    // Check if APP_URL is set (important for email redirects)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (!appUrl) {
      console.warn(
        '⚠️ NEXT_PUBLIC_APP_URL is not set. Email confirmation links may not work correctly.'
      );
    }

    const { data: signUpData, error } = await supabase.auth.signUp({
      email: validated.email,
      password: validated.password,
      options: {
        data: {
          username: validated.username,
        },
        emailRedirectTo: appUrl ? `${appUrl}/auth/callback` : undefined,
      },
    });

    if (error) {
      // Provide more helpful error messages
      if (error.message.includes('email')) {
        throw new Error(
          `Email error: ${error.message}. Please check your email address and try again.`
        );
      }
      if (error.message.includes('password')) {
        throw new Error(
          `Password error: ${error.message}. Please ensure your password meets the requirements.`
        );
      }
      throw new Error(error.message);
    }

    // Log success for debugging
    if (signUpData.user) {
      console.log('✅ User created:', signUpData.user.email);
      if (!signUpData.user.email_confirmed_at) {
        console.log(
          'ℹ️ Email confirmation required. Check Supabase Dashboard if email not received.'
        );
      }
    }

    return undefined;
  });
}

export async function signIn(formData: FormData): Promise<ActionResult> {
  return withErrorHandling(async () => {
    const supabase = await createClient();

    const data = {
      email: formData.get('email') as string,
      password: formData.get('password') as string,
    };

    // Validate input
    const validated = signInSchema.parse(data);

    const { error } = await supabase.auth.signInWithPassword({
      email: validated.email,
      password: validated.password,
    });

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath('/', 'layout');
    return undefined;
  });
}

export async function signInWithGoogle(): Promise<void> {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data.url) {
    redirect(data.url);
  }
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}

export async function resetPassword(formData: FormData): Promise<ActionResult> {
  return withErrorHandling(async () => {
    const supabase = await createClient();

    const data = {
      email: formData.get('email') as string,
    };

    // Validate input
    const validated = resetPasswordSchema.parse(data);

    const { error } = await supabase.auth.resetPasswordForEmail(validated.email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password`,
    });

    if (error) {
      throw new Error(error.message);
    }

    return undefined;
  });
}

export async function updatePassword(formData: FormData): Promise<ActionResult> {
  return withErrorHandling(async () => {
    const supabase = await createClient();

    const data = {
      password: formData.get('password') as string,
      confirmPassword: formData.get('confirmPassword') as string,
    };

    // Validate input
    const validated = newPasswordSchema.parse(data);

    const { error } = await supabase.auth.updateUser({
      password: validated.password,
    });

    if (error) {
      throw new Error(error.message);
    }

    return undefined;
  });
}
