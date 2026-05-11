// Note: Depending on your setup, you may need to explicitly load your .env file.
// If the API key is undefined, run this script using: 
// npx tsx --env-file=.env scripts/test-2factor.ts <mobile>

const apiKey = process.env.TWOFACTOR_API_KEY;
const mobile = process.argv[2] || "YOUR_MOBILE";

async function main() {
  if (!apiKey) {
    console.error("Error: TWOFACTOR_API_KEY is missing from environment variables.");
    return;
  }

  if (mobile === "YOUR_MOBILE" || mobile.length !== 10) {
    console.warn("Usage: npx tsx scripts/test-2factor.ts <10-digit-mobile-number>");
    return;
  }

  console.log(`Sending OTP to ${mobile} using template 'setu_otp'...`);
  const url = `https://2factor.in/API/V1/${apiKey}/SMS/${mobile}/AUTOGEN/setu_otp`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    console.log("\nAPI Response:", data);
    
    if (data.Status === "Success") {
      console.log(`\n✅ OTP sent successfully! Session ID: ${data.Details}`);
      console.log(`\nTo verify, paste the following URL into your browser (replace 123456 with the OTP you received):`);
      console.log(`https://2factor.in/API/V1/${apiKey}/SMS/VERIFY/${data.Details}/123456`);
    } else {
      console.error(`\n❌ Failed to send OTP: ${data.Details}`);
    }
  } catch (error) {
    console.error("Error calling 2Factor API:", error);
  }
}

main();