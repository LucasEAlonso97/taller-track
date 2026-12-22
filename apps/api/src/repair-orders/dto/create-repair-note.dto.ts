import { RequiredText } from '../../common/text.decorators';

export class CreateRepairNoteDto {
  @RequiredText({ name: 'La nota', feminine: true, max: 2000 })
  content!: string;
}
