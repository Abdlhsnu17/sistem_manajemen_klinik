
async function main() {
  try {
    console.log("🧪 Testing Auth Endpoints...\n")

    // 1. Test Register
    console.log("1️⃣  Testing /auth/register...")
    const registerRes = await fetch("http://localhost:4004/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "testuser",
        password: "password123",
        name: "Test User",
        email: "test@example.com",
        role: "pasien",
      }),
    })
    const registerData = await registerRes.json()
    console.log(`Status: ${registerRes.status}`)
    console.log(`Response:`, registerData)
    console.log()

    // 2. Test Login
    console.log("2️⃣  Testing /auth/login...")
    const loginRes = await fetch("http://localhost:4004/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "testuser",
        password: "password123",
      }),
    })
    const loginData = await loginRes.json()
    console.log(`Status: ${loginRes.status}`)
    console.log(`Response:`, loginData)
    console.log()

    // 3. Test Request Password Reset
    console.log("3️⃣  Testing /auth/request-password-reset...")
    const resetReqRes = await fetch("http://localhost:4004/api/auth/request-password-reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "test@example.com",
      }),
    })
    const resetReqData = (await resetReqRes.json()) as { token?: string }
    console.log(`Status: ${resetReqRes.status}`)
    console.log(`Response:`, resetReqData)
    const resetToken = resetReqData.token
    console.log()

    // 4. Test Reset Password
    if (resetToken) {
      console.log("4️⃣  Testing /auth/reset-password...")
      const resetRes = await fetch("http://localhost:4004/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: resetToken,
          password: "newpassword456",
        }),
      })
      const resetData = await resetRes.json()
      console.log(`Status: ${resetRes.status}`)
      console.log(`Response:`, resetData)
      console.log()

      // 5. Test Login with New Password
      console.log("5️⃣  Testing /auth/login with new password...")
      const loginNewRes = await fetch("http://localhost:4004/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "testuser",
          password: "newpassword456",
        }),
      })
      const loginNewData = await loginNewRes.json()
      console.log(`Status: ${loginNewRes.status}`)
      console.log(`Response:`, loginNewData)
    }

    console.log("\n✅ Auth tests completed!")
    process.exit(0)
  } catch (error) {
    console.error("❌ Test error:", error)
    process.exit(1)
  }
}

main()
