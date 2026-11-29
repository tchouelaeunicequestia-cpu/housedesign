import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OnEvent } from '@nestjs/event-emitter';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { UserService } from '../user/user.service';
import { AssetService } from '../asset/asset.service';
import { AssetCategory, AssetStatus } from '../asset/entities/asset.entity';

@Injectable()
export class AiAgentService {
  private readonly logger = new Logger(AiAgentService.name);
  private readonly apiKey: string | undefined;

  constructor(
    private readonly mailerService: MailerService,
    private readonly userService: UserService,
    private readonly assetService: AssetService,
    private readonly configService: ConfigService,
  ) {
    this.apiKey = this.configService.get<string>('ANTHROPIC_API_KEY')?.trim();

    if (!this.apiKey) {
      this.logger.warn(
        'Claude integration is disabled. Set ANTHROPIC_API_KEY to enable AI routines.',
      );
    }
  }

  private async askClaude(system: string, prompt: string): Promise<string> {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.apiKey as string,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.configService.get<string>('ANTHROPIC_MODEL') || 'claude-haiku-5-5',
        max_tokens: 1024,
        system,
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(60_000),
    });

    if (!response.ok) {
      throw new Error(`Claude API error ${response.status}: ${await response.text()}`);
    }

    const data = (await response.json()) as {
      content: { type: string; text?: string }[];
    };
    return data.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('')
      .trim();
  }

  // 1. Daily Routine: Generate Industry Tip & Email Users
  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async generateDailyIndustryTip() {
    if (!this.apiKey) return;

    this.logger.log('Running daily AI agent routine to generate industry tip...');
    
    try {
      const content = await this.askClaude(
        'You are an expert civil engineer and architect.',
        'Write a short (2-3 paragraphs) insightful tip or news-style piece about modern sustainable civil engineering or home design. Do not invent news, figures or events. Put a catchy title alone on the first line. Use plain text without Markdown.',
      );
      if (!content) return;

      // Split first line (title) from the rest (description)
      const lines = content.split('\n');
      const title = lines[0].replace(/['"]+/g, '').replace('Title: ', '').trim();
      const description = lines.slice(1).join('\n').trim();

      // Create an asset out of it so it's displayed on the platform
      const asset = await this.assetService.create({
        title: title,
        description: description,
        price: 0,
        category: AssetCategory.DESIGN,
        status: AssetStatus.AVAILABLE,
      });

      this.logger.log(`Created new AI Asset: ${asset.title}`);

      // Notify users via email
      await this.notifyUsers('Daily Engineering Tip', `Check out today's insight:\n\n${title}\n\n${description}`);
      
    } catch (error) {
      this.logger.error('Failed to run daily AI routine:', error);
    }
  }

  // 2. Immediate Reaction: When a project is completed
  @OnEvent('project.completed')
  async handleProjectCompletedEvent(payload: { projectId: string; projectTitle: string; notes: string }) {
    if (!this.apiKey) return;

    this.logger.log(`Handling project.completed event for project ${payload.projectId}...`);
    
    try {
      // Ask AI to summarize the notes into a public-facing asset
      const summary = await this.askClaude(
        'You are an expert technical writer for civil engineering. Use only the facts provided. Use plain text without Markdown.',
        `Summarize these project completion notes into a polished 2-paragraph public showcase description for our marketplace. Project Title: ${payload.projectTitle}. Notes: ${payload.notes}`,
      );
      if (!summary) return;

      // Create an asset connected to the project
      const asset = await this.assetService.create({
        title: `Project Showcase: ${payload.projectTitle}`,
        description: summary,
        price: 0,
        category: AssetCategory.DESIGN, // Or maybe object/land
        status: AssetStatus.AVAILABLE,
        projectId: payload.projectId,
      });

      this.logger.log(`Created new Project Showcase Asset: ${asset.title}`);

      // Notify users
      await this.notifyUsers('New Project Completed', `We just completed a new project: ${payload.projectTitle}!\n\nRead the summary:\n${summary}`);
      
    } catch (error) {
      this.logger.error('Failed to handle project.completed event:', error);
    }
  }

  // Helper method to email all users
  private async notifyUsers(subject: string, text: string) {
    try {
      // Get all active users (assuming we want to email everyone)
      const users = await this.userService.findAll();
      const emails = users.map(u => u.email).filter(Boolean);

      if (emails.length === 0) return;

      // BCC keeps every user's email address hidden from the other recipients.
      await this.mailerService.sendMail({
        bcc: emails,
        subject: `[Civil Engineer Platform] ${subject}`,
        text: text,
      });
      
      this.logger.log(`Sent email notification to ${emails.length} users.`);
    } catch (error) {
      this.logger.error('Failed to send email notifications:', error);
    }
  }
}
