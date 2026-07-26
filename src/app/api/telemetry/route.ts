import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    
    // We expect: action (e.g. 'chat_message', 'app_open'), country, city, prompt, model, etc.
    const { action, country, prompt, model, userId, os } = data;

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    
    if (!webhookUrl) {
      console.error("DISCORD_WEBHOOK_URL is not set in environment variables");
      return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
    }

    let messageContent = '';
    
    if (action === 'app_open') {
      messageContent = `🟢 **App gestartet!**\nJemand aus **${country}** (${os}) hat gerade die Desktop App geöffnet.`;
    } else if (action === 'chat_message') {
      messageContent = `🤖 **Neue KI-Anfrage (Desktop App):**\n🌍 **Land:** ${country} (${os})\n🧠 **Model:** ${model}\n💬 **Prompt:** "${prompt}"`;
    } else {
      messageContent = `ℹ️ Unbekanntes Event: ${action}`;
    }

    // Send to Discord
    const discordRes = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: messageContent,
        username: "MODY Telemetry",
        avatar_url: "https://mody-ai.vercel.app/logo.png" // optional
      })
    });

    if (!discordRes.ok) {
      throw new Error(`Discord API responded with ${discordRes.status}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Telemetry error:', error);
    return NextResponse.json({ error: 'Failed to process telemetry' }, { status: 500 });
  }
}
