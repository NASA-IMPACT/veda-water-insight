import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import markdownit from 'markdown-it';
import { transformToDatasetsList, processTaxonomies } from './data';
import type {
  DatasetMetadata,
  ContentMetadata,
  DatasetWithContent,
  StoryWithContent,
  StoryMetadata,
} from 'app/types/content';

const STORY_CONTENT_PATH = path.join(
  process.cwd(),
  'app',
  'content',
  'stories',
);
const DATASET_CONTENT_PATH = path.join(
  process.cwd(),
  'app',
  'content',
  'datasets',
);
const TOPIC_CONTENT_PATH = path.join(process.cwd(), 'app', 'content', 'topics');

const DATASET_INFO_CONTENT_PATH = path.join(
  process.cwd(),
  'app',
  'content',
  'dataset-information',
);

const md = markdownit();

export function parseAttributes(obj) {
  const mdxData = {
    ...obj,
    ...(obj.layers
      ? {
          layers: obj.layers?.map((l) => ({
            ...l,
            parentDataset: { id: obj.id },
          })),
        }
      : {}),
  };
  const convert = (obj) => {
    return Object.keys(obj).reduce(
      (acc, key) => {
        if (typeof obj[key] === 'object' && obj[key] !== null) {
          acc[key] = convert(obj[key]);
        } else if (typeof obj[key] === 'string') {
          if (obj[key].includes('::markdown')) {
            const v = obj[key];
            const p = v.replace(/^::markdown ?/, '');
            // Conver the string to HTML
            const parsedVal = md.render(p);
            acc[key] = parsedVal.replaceAll(/(\r\n|\n|\r)/gm, '');
            return acc;
          }

          if (obj[key].includes('::js')) {
            const v = obj[key];
            const p = v.replace(/^::js ?/, '').replaceAll('\\n', '\n');
            acc[key] = p;
            return acc;
          } else {
            acc[key] = obj[key];
          }
        } else {
          acc[key] = obj[key];
        }
        return acc;
      },
      Array.isArray(obj) ? [] : {},
    );
  };

  return convert(mdxData);
}

// 'wq-models.stories.mdx' -> 'wq-models' (file keeps .stories, URL doesn't)
function getSlug(file: string) {
  return path.basename(file, path.extname(file)).replace(/\.stories$/, '');
}

function getMDXFiles(dir) {
  return fs.readdirSync(dir).filter((file) => path.extname(file) === '.mdx');
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

// Root-relative asset paths in content (e.g. src='/images/...') bypass Next's
// basePath, so prefix them here. Only matches paths starting right after a
// quote, bracket, whitespace or '=' so absolute URLs are left alone.
export function prefixAssetPaths(content: string, basePath = BASE_PATH) {
  if (!basePath) return content;
  return content.replace(
    /(^|[\s'"`({=])\/(images|charts)\//gm,
    `$1${basePath}/$2/`,
  );
}

function readMDXFile(filePath) {
  const rawContent = prefixAssetPaths(fs.readFileSync(filePath, 'utf-8'));
  const parsedData = matter(rawContent);
  return parsedData;
}

function getMDXData(dir): ContentMetadata[] {
  const mdxFiles = getMDXFiles(dir);
  return mdxFiles.map((file) => {
    const { content, data } = readMDXFile(path.join(dir, file));
    const parsedData = parseAttributes(data);
    const processedData = processTaxonomies(parsedData);
    const slug = getSlug(file);

    return {
      metadata: processedData,
      slug,
      content,
    };
  });
}

function getMDXMetaData(dir: string): ContentMetadata[] {
  const mdxFiles = getMDXFiles(dir);
  return mdxFiles.map((file) => {
    const { data } = readMDXFile(path.join(dir, file));
    const parsedData = parseAttributes(data);
    const processedData = processTaxonomies(parsedData);
    const slug = getSlug(file);
    return {
      metadata: processedData,
      slug,
    };
  });
}

export function getStoriesMetadata(): StoryMetadata[] {
  return getMDXMetaData(STORY_CONTENT_PATH) as StoryMetadata[];
}

export function getStories() {
  return getMDXData(STORY_CONTENT_PATH) as StoryWithContent[];
}

export function getTopicsMetadata(): StoryMetadata[] {
  return getMDXMetaData(TOPIC_CONTENT_PATH) as StoryMetadata[];
}

export function getTopics() {
  return getMDXData(TOPIC_CONTENT_PATH) as StoryWithContent[];
}

export function getDatasetInformationMetadata(): StoryMetadata[] {
  return getMDXMetaData(DATASET_INFO_CONTENT_PATH) as StoryMetadata[];
}

export function getDatasetInformation() {
  return getMDXData(DATASET_INFO_CONTENT_PATH) as StoryWithContent[];
}

export function getDatasetsMetadata(): DatasetMetadata[] {
  return getMDXMetaData(DATASET_CONTENT_PATH) as DatasetMetadata[];
}

export function getDatasets(): DatasetWithContent[] {
  return getMDXData(DATASET_CONTENT_PATH) as DatasetWithContent[];
}

export function getTransformedDatasetMetadata() {
  return transformToDatasetsList(getDatasetsMetadata());
}

export function getTransformedDatasets() {
  return transformToDatasetsList(getDatasets());
}
