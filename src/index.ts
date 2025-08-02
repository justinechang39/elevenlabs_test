import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

class ElevenLabsTranscriber {
  private client: ElevenLabsClient;

  constructor() {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      throw new Error(
        'ELEVENLABS_API_KEY environment variable is required. Create a .env file with your API key.'
      );
    }
    this.client = new ElevenLabsClient({ apiKey });
  }

  async transcribeFile(filePath: string) {
    const fileBuffer = fs.readFileSync(filePath);
    const audioBlob = new Blob([fileBuffer], {
      type: this.getMimeType(filePath),
    });

    const transcription = await this.client.speechToText.convert({
      file: audioBlob,
      modelId: 'scribe_v1',
      tagAudioEvents: true,
      languageCode: 'eng',
      diarize: true,
    });

    return transcription;
  }

  private getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.m4a': 'audio/mp4',
      '.flac': 'audio/flac',
      '.ogg': 'audio/ogg',
      '.mp4': 'video/mp4',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo',
      '.mkv': 'video/x-matroska',
    };
    return mimeTypes[ext] || 'audio/mpeg';
  }

  async processDirectory(directoryPath: string) {
    const files = fs.readdirSync(directoryPath);
    const audioFiles = files.filter((file) =>
      /\.(mp3|wav|m4a|flac|ogg|mp4|mov|avi|mkv)$/i.test(file)
    );

    if (audioFiles.length === 0) {
      console.log('No audio/video files found in the directory.');
      return;
    }

    console.log(`Found ${audioFiles.length} audio/video files to transcribe.`);

    for (const file of audioFiles) {
      const filePath = path.join(directoryPath, file);
      const outputPath = path.join(
        directoryPath,
        `${path.parse(file).name}.json`
      );

      try {
        console.log(`Transcribing: ${file}...`);
        const transcription = await this.transcribeFile(filePath);

        fs.writeFileSync(outputPath, JSON.stringify(transcription, null, 2));
        console.log(`✓ Transcription saved: ${outputPath}`);
      } catch (error) {
        console.error(`✗ Failed to transcribe ${file}:`, error);
      }
    }
  }
}

async function main() {
  try {
    const transcriber = new ElevenLabsTranscriber();
    const transcribeDir = path.join(process.cwd(), 'to transcribe');

    if (!fs.existsSync(transcribeDir)) {
      console.error(
        `Directory "${transcribeDir}" does not exist. Please create it and add your audio files.`
      );
      return;
    }

    await transcriber.processDirectory(transcribeDir);
    console.log('Transcription complete!');
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
