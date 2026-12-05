import { And, In, LessThan, MoreThan, Not, Repository } from 'typeorm';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { MailerService } from '@nestjs-modules/mailer';
import { Appointment, AppointmentStatus } from './appointment.entity';
import { CreateAppointmentDto } from './dto/appointment.dto';

@Injectable()
export class AppointmentService {
  private readonly logger = new Logger(AppointmentService.name);

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) {}

  /** Length of one appointment in minutes (APPOINTMENT_SLOT_MINUTES, default 60). */
  private get slotMinutes(): number {
    const value = Number(this.configService.get('APPOINTMENT_SLOT_MINUTES'));
    return Number.isFinite(value) && value > 0 ? value : 60;
  }

  private get emailEnabled(): boolean {
    const host = this.configService.get<string>('SMTP_HOST');
    const user = this.configService.get<string>('SMTP_USER');
    return !!host && host !== 'smtp.example.com' && !!user;
  }

  /** Throws if another pending or confirmed appointment overlaps this time. */
  private async assertSlotFree(date: Date, excludeId?: string): Promise<void> {
    const slotMs = this.slotMinutes * 60_000;
    const clash = await this.appointmentRepository.findOne({
      where: {
        status: In([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
        appointmentDate: And(
          MoreThan(new Date(date.getTime() - slotMs)),
          LessThan(new Date(date.getTime() + slotMs)),
        ),
        ...(excludeId ? { id: Not(excludeId) } : {}),
      },
    });
    if (clash) {
      throw new ConflictException(
        'This time is already taken. Please choose another time.',
      );
    }
  }

  private formatDate(date: Date): string {
    return new Date(date).toLocaleString('en-GB', {
      dateStyle: 'full',
      timeStyle: 'short',
    });
  }

  /** Sends an email without ever failing the request that triggered it. */
  private async send(to: string, subject: string, text: string): Promise<void> {
    if (!this.emailEnabled || !to) return;
    try {
      await this.mailerService.sendMail({ to, subject, text });
    } catch (error) {
      this.logger.error(`Could not send email "${subject}"`, error as Error);
    }
  }

  async create(createDto: CreateAppointmentDto): Promise<Appointment> {
    const date = new Date(createDto.appointmentDate);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Invalid appointment date.');
    }
    if (date.getTime() < Date.now()) {
      throw new BadRequestException('The appointment must be in the future.');
    }
    await this.assertSlotFree(date);

    const appointment = this.appointmentRepository.create({
      ...createDto,
      appointmentDate: date,
      status: AppointmentStatus.PENDING,
    });
    const saved = await this.appointmentRepository.save(appointment);

    const engineerEmail = this.configService.get<string>('ENGINEER_NOTIFY_EMAIL');
    if (engineerEmail) {
      void this.send(
        engineerEmail,
        'New appointment request',
        [
          'A new appointment was requested on the website.',
          '',
          `Name: ${saved.name}`,
          `Email: ${saved.email}`,
          `Phone: ${saved.phone || '-'}`,
          `Date: ${this.formatDate(saved.appointmentDate)}`,
          `Service: ${saved.serviceType || '-'}`,
          `Notes: ${saved.notes || '-'}`,
          '',
          'Log in to the admin area to confirm or cancel it.',
        ].join('\n'),
      );
    }

    return saved;
  }

  async findAll(): Promise<Appointment[]> {
    return this.appointmentRepository.find({
      order: { appointmentDate: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Appointment> {
    const appointment = await this.appointmentRepository.findOne({ where: { id } });
    if (!appointment) {
      throw new NotFoundException(`Appointment with ID "${id}" not found`);
    }
    return appointment;
  }

  async updateStatus(id: string, status: AppointmentStatus): Promise<Appointment> {
    const appointment = await this.findOne(id);
    const previous = appointment.status;
    if (previous === status) return appointment;

    // Reopening a cancelled or completed appointment must not clash with another
    if (status === AppointmentStatus.PENDING || status === AppointmentStatus.CONFIRMED) {
      await this.assertSlotFree(new Date(appointment.appointmentDate), id);
    }

    appointment.status = status;
    const saved = await this.appointmentRepository.save(appointment);

    const when = this.formatDate(saved.appointmentDate);
    if (status === AppointmentStatus.CONFIRMED) {
      void this.send(
        saved.email,
        'Your appointment is confirmed - House Design',
        `Hello ${saved.name},\n\nYour appointment on ${when} is confirmed.\n\nIf you need to change it, please contact us.\n\nHouse Design`,
      );
    } else if (status === AppointmentStatus.CANCELLED) {
      void this.send(
        saved.email,
        'Your appointment was cancelled - House Design',
        `Hello ${saved.name},\n\nWe are sorry, your appointment on ${when} was cancelled.\nPlease book another time on our website or contact us.\n\nHouse Design`,
      );
    }

    return saved;
  }

  async remove(id: string): Promise<void> {
    const result = await this.appointmentRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Appointment with ID "${id}" not found`);
    }
  }
}
