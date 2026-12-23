/**
 * Email/password auth against Firebase Auth.
 * Maps Firebase error codes to short messages the login screens can show.
 */

import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  User,
} from "firebase/auth";

import { auth } from "./firebase";

class AuthService {
  /** Signs in and returns the Firebase user. Throws a readable string on failure. */
  static async login(email: string, password: string): Promise<User> {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password,
      );
      return userCredential.user;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }
  /** Ends the current Firebase session. */
  static async logout(): Promise<void> {
    await signOut(auth);
  }
  /** Sends a password-reset email. Resolves true when Firebase accepts the address. */
  static async forgotPassword(email: string): Promise<boolean> {
    try {
      await sendPasswordResetEmail(auth, email);
      return true;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /** Turns a Firebase auth error into a message safe to show in the UI. */
  static handleError(error: any): string {
    switch (error.code) {
      case "auth/user-not-found":
        return "No user found with this email.";
      case "auth/wrong-password":
        return "Incorrect password.";
      case "auth/invalid-email":
        return "Invalid email address.";
      case "auth/invalid-credential":
        return "Invalid email or password.";
      case "auth/too-many-requests":
        return "Too many attempts. Please try again later.";
      default:
        return error.message ?? "An unexpected error occurred.";
    }
  }
}

export default AuthService;
