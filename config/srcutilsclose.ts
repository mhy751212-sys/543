import { ChatInputCommandInteraction, User, TextChannel } from 'discord.js';
import fs from 'node:fs';
import path from 'node:path';
import { prisma } from '../index';

export async function closeTicketAndTranscript(
    interaction: ChatInputCommandInteraction | null,
    targetUser: User,
    channel: TextChannel
) {
    try {
        const messages = await channel.messages.fetch({ limit: 100 }).catch(() => null);
        let transcript = `=== 티켓 대화 기록 (${channel.name}) ===\n\n`;

        if (messages) {
            messages.reverse().forEach(m => {
                transcript += `[${m.createdAt.toLocaleString()}] ${m.author.tag}: ${m.content}\n`;
            });
        }

        const uploadDir = path.join(process.cwd(), 'uploads');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const fileName = `transcript-${channel.id}-${Date.now()}.txt`;
        const filePath = path.join(uploadDir, fileName);
        fs.writeFileSync(filePath, transcript);

        try {
            await targetUser.send({
                content: '요청하신 티켓이 종료되었습니다. 대화 기록(Transcript) 파일입니다.',
                files: [filePath]
            });
        } catch (e) {
            console.log('유저에게 DM을 전송할 수 없습니다.');
        }

        await prisma.ticket.delete({
            where: { channelId: channel.id }
        }).catch(() => {});

        await channel.delete().catch(() => {});

    } catch (error) {
        console.error('트랜스크립트 및 종료 처리 중 오류:', error);
    }
}