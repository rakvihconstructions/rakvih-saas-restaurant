"use client";
import { SecondFactor } from "@/components/auth/SecondFactor";
export default function Verify() {
  return (
    <main className="min-h-screen flex justify-center items-center bg-green-50">
      <SecondFactor challenge />
    </main>
  );
}
