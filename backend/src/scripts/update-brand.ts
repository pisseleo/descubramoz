import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { ConfigurationsService } from '../modules/configurations/configurations.service';

async function main() {
  const color = process.argv[2] || '#00C255';
  const title = process.argv[3] || 'Descubra Moçambique';
  const logo = process.argv[4];
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  try {
    const configs = app.get(ConfigurationsService);
    await configs.upsertByType('theme_color', { value: color });
    await configs.upsertByType('site_title', { value: title });
    if (logo) {
      await configs.upsertByType('site_logo', { value: logo });
    }
    process.stdout.write(`Updated theme_color=${color} and site_title=${title}${logo ? ` and site_logo=${logo}` : ''}\n`);
  } finally {
    await app.close();
  }
}

main().catch((err) => {
  process.stderr.write(`Error updating brand: ${err?.message || err}\n`);
  process.exit(1);
});

