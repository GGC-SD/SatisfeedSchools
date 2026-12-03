"use client"

import { useEffect, useState, ChangeEvent, FormEvent } from "react";
import { auth } from "@/firebase/firebaseConfig";
import { signInWithEmailAndPassword, sendEmailVerification, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { Form, Button, Alert, Card } from "react-bootstrap";
import { useAuth } from "@/firebase/authContext";
import Link from "next/link";
import { SidebarLayout } from "@/components/ui/sidebar";

interface LoginForm {
  email: string;
  password: string;
}

export default function Login() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<LoginForm>({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [showResend, setShowResend] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  // if the user is already logged in, skip the login page.
  useEffect(() => {
      if (!loading && user) {
          router.replace("/dashboard-insights");
      }
  }, [user, loading, router]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const userCredential = await signInWithEmailAndPassword(auth, form.email, form.password);
      const user = userCredential.user;

      if (!user.emailVerified) {
        setError("Please verify your email before logging in.");
        setShowResend(true);
        return;
      }

      router.push("/dashboard-insights");
    } catch (loginError) {
      setError((loginError as Error).message);
    }
  };

  const handleResendVerification = async () => {
    try {
      const currentUser = auth.currentUser;
      if (currentUser && !currentUser.emailVerified) {
        await sendEmailVerification(currentUser);
        await signOut(auth);
        setResendMessage("Verification email sent. Please check your inbox.");
      } else {
        setResendMessage("No user found or email already verified.");
      }
    } catch {
      setResendMessage("Failed to send verification email.");
    }
  };

  // Hide the form while checking login or redirecting.
  if (loading || user) return null;

  return (
    <SidebarLayout>
      <main className="login-page">
        <Card className="login-card">
          <div className="login-brand">
            <img src="/Satisfeed logo.svg" alt="Satisfeed" width={260} />
          </div>

          <div className="login-form-panel">
            <div className="login-form">
              <h1 className="h3 mb-4">Login</h1>
              {error && <Alert variant="danger">{error}</Alert>}
              <Form onSubmit={handleSubmit}>
                <Form.Group controlId="login-email" className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control type="email" name="email" autoComplete="username" onChange={handleChange} required />
                </Form.Group>
                <Form.Group controlId="login-password" className="mb-3">
                  <Form.Label>Password</Form.Label>
                  <Form.Control type="password" name="password" autoComplete="current-password" onChange={handleChange} required />
                </Form.Group>
                <Button type="submit" variant="warning" className="login-submit w-100">Login</Button>
              </Form>

              {showResend && (
                <div className="text-center mt-3">
                  <Button variant="warning" size="sm" onClick={handleResendVerification}>
                    Resend Verification Email
                  </Button>
                  {resendMessage && <p className="mt-2">{resendMessage}</p>}
                </div>
              )}

              <p className="mt-3 mb-0 text-center">
                <Link href="/register">Create Account</Link> |{" "}
                <Link href="/forgot-password">Forgot Password?</Link>
              </p>
            </div>
          </div>
        </Card>
      </main>
    </SidebarLayout>
  );
}