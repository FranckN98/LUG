import React from 'react';
import { notFound } from 'next/navigation';
import { generateMetadataForPath } from '@/lib/seo';

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return generateMetadataForPath(props.params, '/imprint');
}

export default function ImprintPage() {
  // The registered street, building number and postal code are not confirmed.
  // Keep the legal route unavailable instead of publishing incomplete details.
  notFound();
}
