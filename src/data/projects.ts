import { getCollection } from 'astro:content';

/* A paper under double-blind review is kept out of every page until its decision. */
export const listedProjects = () => getCollection('projects', ({ data }) => !data.underReview);
