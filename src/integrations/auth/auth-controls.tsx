// Created by the Lovable Auth integration. Restyle these controls in this
// file to fit the app, and render them wherever the app needs them. Keep each
// lovable.auth call written inside its button's onClick, before any await, so
// the browser allows its popup.
import { useRouter } from "@tanstack/react-router";
import { useState, type ReactElement } from "react";

import { lovable } from "@/integrations/lovable-client";

const buttonClass =
  "inline-flex h-9 items-center justify-center rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-50";

type AuthOutcome = Promise<{ error: Error | null }>;

// Shows a failed sign-in, sign-up or sign-out, and reloads the route data
// after one that succeeded.
function useSettle(setError: (message: string | null) => void): (pending: AuthOutcome) => void {
  const router = useRouter();
  const settle = async (pending: AuthOutcome): Promise<void> => {
    const result = await pending;
    if (result.error !== null) {
      setError(result.error.message);
      return;
    }
    setError(null);
    await router.invalidate();
  };
  return (pending) => {
    void settle(pending);
  };
}

type SignInButtonsProps = {
  // The app page to land on after signing in.
  callbackURL?: string;
  // The route that shows these controls, where a failed sign-in returns.
  errorCallbackURL?: string;
  // The app's language, passed on to the hosted pages.
  locale: string;
  // Leave Create account out when the app offers social sign-in only.
  showSignUp?: boolean;
  className?: string;
};

// Sign in and Create account for signed-out visitors. Both open the hosted
// pages without loginMethod or loginHint, so visitors pick their sign-in
// method there.
export function SignInButtons({
  callbackURL = "/",
  errorCallbackURL = "/",
  locale,
  showSignUp = true,
  className = "flex flex-wrap items-center gap-2",
}: SignInButtonsProps): ReactElement {
  const [error, setError] = useState<string | null>(null);
  const settle = useSettle(setError);
  const options = { callbackURL, errorCallbackURL, locale };

  return (
    <div className={className}>
      <button
        type="button"
        className={`${buttonClass} bg-primary text-primary-foreground hover:bg-primary/90`}
        onClick={() => {
          settle(lovable.auth.signIn(options));
        }}
      >
        प्रवेश करा
      </button>
      {showSignUp && (
        <button
          type="button"
          className={`${buttonClass} border border-input bg-background hover:bg-accent`}
          onClick={() => {
            settle(lovable.auth.signUp(options));
          }}
        >
          खाते तयार करा
        </button>
      )}
      {error !== null && (
        <p role="alert" className="w-full text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

type AccountControlsProps = {
  // The app's language, passed on to the hosted account page.
  locale: string;
  // Leave Sign out to another place on the screen, such as the sidebar.
  showSignOut?: boolean;
  className?: string;
};

// The signed-in user with Manage account and Sign out. Renders nothing while
// signed out.
export function AccountControls({
  locale,
  showSignOut = true,
  className = "flex flex-wrap items-center gap-2",
}: AccountControlsProps): ReactElement | null {
  const { data: session } = lovable.auth.useSession();
  const [error, setError] = useState<string | null>(null);
  const settle = useSettle(setError);
  const user = session?.user;
  if (!user) return null;

  return (
    <div className={className}>
      {user.image && <img src={user.image} alt="" className="size-8 rounded-full object-cover" />}
      <span className="hidden max-w-48 truncate text-sm font-medium sm:inline">
        {user.name || user.email || "प्रवेश केला आहे"}
      </span>
      <button
        type="button"
        className={`${buttonClass} border border-input bg-background hover:bg-accent`}
        onClick={() => {
          const result = lovable.auth.openAccount({ locale });
          setError(result.error?.message ?? null);
        }}
      >
        खाते
      </button>
      {showSignOut && (
        <button
          type="button"
          className={`${buttonClass} hover:bg-accent`}
          onClick={() => {
            settle(lovable.auth.signOut({ callbackURL: "/" }));
          }}
        >
          बाहेर पडा
        </button>
      )}
      {error !== null && (
        <p role="alert" className="w-full text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
