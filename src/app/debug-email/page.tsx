"use client";

import { useState } from "react";
import { Mail, Send, CheckCircle, XCircle } from "lucide-react";

export default function DebugEmailPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleTestEmail = async () => {
    if (!email) return;

    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/debug/test-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="bg-white shadow rounded-lg p-6">
          <div className="text-center mb-6">
            <Mail className="mx-auto h-12 w-12 text-blue-600" />
            <h1 className="mt-4 text-xl font-bold text-gray-900">
              Email Debug Tool
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Test the invitation email functionality
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Test Email Address
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="your.email@example.com"
              />
            </div>

            <button
              onClick={handleTestEmail}
              disabled={loading || !email}
              className="w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="h-4 w-4 mr-2" />
              {loading ? "Sending..." : "Send Test Email"}
            </button>
          </div>

          {result && (
            <div
              className={`mt-6 p-4 rounded-md ${
                result.success
                  ? "bg-green-50 border border-green-200"
                  : "bg-red-50 border border-red-200"
              }`}
            >
              <div className="flex">
                {result.success ? (
                  <CheckCircle className="h-5 w-5 text-green-400" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-400" />
                )}
                <div className="ml-3">
                  <h3
                    className={`text-sm font-medium ${
                      result.success ? "text-green-800" : "text-red-800"
                    }`}
                  >
                    {result.message}
                  </h3>
                  {result.error && (
                    <div className="mt-2 text-sm text-red-700">
                      <strong>Error:</strong>{" "}
                      {JSON.stringify(result.error, null, 2)}
                    </div>
                  )}
                  {result.data && (
                    <div className="mt-2 text-sm text-green-700">
                      <strong>Result:</strong>{" "}
                      {JSON.stringify(result.data, null, 2)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 text-xs text-gray-500">
            <p>
              <strong>Environment Check:</strong>
            </p>
            <p>
              • Resend API Key:{" "}
              {process.env.RESEND_API_KEY ? "✅ Set" : "❌ Missing"}
            </p>
            <p>
              • App URL:{" "}
              {process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
