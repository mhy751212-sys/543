import { Events, Message } from 'discord.js';
import fs from 'node:fs';
import path from 'node:path';
import { prisma } from '../index';

export default {
    name: Events.MessageCreate,
    async execute(message: Message) {
        if (message.author.bot) return;
        
        const ticket = await prisma.ticket.findUnique({
            where: { channelId: message.channel.id }
        }).catch(() => null);

        if (ticket) {
            await prisma.ticket.update({
                where: { channelId: message.channel.id },
                data: { lastMessageAt: new Date(), warningSent: false }
            }).catch(() => {});
        }

        if (message.attachments.size > 0) {
            const uploadDir = path.join(process.cwd(), 'uploads');
            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
            }

            for (const [_, attachment] of message.attachments) {
                if (attachment.contentType && attachment.contentType.startsWith('image/')) {
                    try {
                        const response = await fetch(attachment.url);
                        const buffer = Buffer.from(await response.arrayBuffer());
                        const filename = `ticket-${message.channel.id}-${Date.now()}-${attachment.name}`;
                        fs.writeFileSync(path.join(uploadDir, filename), buffer);
                        console.log(`[서버 사진 저장 완료]: ${filename}`);
                    } catch (error) {
                        console.error('[사진 저장 실패]:', error);
                    }
                }
            }
        }
    }
};