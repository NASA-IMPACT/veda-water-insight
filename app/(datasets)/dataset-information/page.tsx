import React from 'react';
import dynamic from 'next/dynamic';
import { getDatasetInformationMetadata } from 'app/content/utils/mdx';
import { DATASET_INFO_PATH } from 'app/config';

// @NOTE: Dynamically load to ensure only CSR since these depends on VedaUI ContextProvider for routing...
const StoriesHub = dynamic(() => import('../stories/hub'), {
  ssr: false,
  loading: () => <p>Loading...</p>, // @NOTE @TODO: We need a loading state!!!
});

export default function Page() {
  const items = getDatasetInformationMetadata().map((d) => ({
    ...d.metadata,
    path: `${DATASET_INFO_PATH}/${d.slug}`,
  }));

  return (
    <div className='grid-container'>
      <div className='margin-top-8 margin-bottom-3'>
        <h1 className='font-sans-xl'>Dataset Information</h1>
        <p className='font-sans-md margin-top-1'>
          Learn how our datasets are produced, what they contain, and how they
          improve on previous versions.
        </p>
      </div>
      <StoriesHub stories={items} />
    </div>
  );
}
