import { NextResponse } from 'next/server';
import os from 'os';

export async function GET() {
    try {
        const interfaces = os.networkInterfaces();
        let localIP = 'localhost';

        // Find local IP address
        for (const name of Object.keys(interfaces)) {
            const nets = interfaces[name];
            if (!nets) continue;

            for (const net of nets) {
                // Skip internal and non-IPv4 addresses
                if (net.family === 'IPv4' && !net.internal) {
                    localIP = net.address;
                    break;
                }
            }
        }

        return NextResponse.json({ ip: localIP });
    } catch (error) {
        return NextResponse.json({ ip: 'localhost' });
    }
}
