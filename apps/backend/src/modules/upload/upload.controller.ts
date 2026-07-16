import {
  Controller, Post, UseInterceptors, UploadedFile,
  UseGuards, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

const ALLOWED_TYPES = ['.jpg', '.jpeg', '.png', '.webp', '.gif']
const MAX_SIZE      = 5 * 1024 * 1024 // 5MB

@ApiTags('upload')
@Controller('upload')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UploadController {

  @Post('image')
  @ApiOperation({ summary: 'Upload product image' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: join(process.cwd(), 'uploads', 'products'),
      filename: (_req, file, cb) => {
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`
        cb(null, `${unique}${extname(file.originalname).toLowerCase()}`)
      },
    }),
    limits: { fileSize: MAX_SIZE },
    fileFilter: (_req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase()
      if (!ALLOWED_TYPES.includes(ext)) {
        return cb(new BadRequestException(`Tipo no permitido. Usá: ${ALLOWED_TYPES.join(', ')}`), false)
      }
      cb(null, true)
    },
  }))
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No se recibió ningún archivo')
    const url = `${process.env.API_URL ?? 'http://localhost:3001'}/uploads/products/${file.filename}`
    return { url, filename: file.filename, size: file.size }
  }
}
