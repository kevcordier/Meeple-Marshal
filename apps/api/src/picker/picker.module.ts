import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { LibraryModule } from '../library/library.module.js';
import { PickerController } from './picker.controller.js';
import { PickerService } from './picker.service.js';

@Module({
  imports: [LibraryModule, AuthModule],
  controllers: [PickerController],
  providers: [PickerService],
})
export class PickerModule {}
