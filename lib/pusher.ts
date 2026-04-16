import Pusher from 'pusher';

const pusherConfig = {
    appId: process.env.PUSHER_APP_ID || '',
    key: process.env.NEXT_PUBLIC_PUSHER_KEY || '',
    secret: process.env.PUSHER_SECRET || '',
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || '',
    useTLS: true,
};

const isConfigured = pusherConfig.appId && pusherConfig.key && pusherConfig.secret;

export const pusher = isConfigured
    ? new Pusher(pusherConfig)
    : {
        trigger: async (...args: any[]) => {
            console.warn('MISSION WARNING: Pusher not configured. Event dropped:', args);
            return {};
        }
    } as unknown as Pusher;
