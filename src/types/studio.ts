export interface StudioImage {
  src: string;
  label?: string;
  alt: string;
  width: number;
  height: number;
}

export interface CoursePoster extends StudioImage {
  courseId: string;
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  address: string;
  audience: string;
  price: number;
  deposit: number;
  depositDeadline: string;
  enrollmentUrl: string;
  enrollmentLabel: string;
  content: string[];
  objectives: string[];
  included: string[];
  materialNotice: string;
}

export interface Material {
  id: string;
  name: string;
  description: string;
  category: string;
  store: string;
  url: string;
  image?: StudioImage;
}

export interface MaterialCategory {
  id: string;
  name: string;
}

export interface StudioContent {
  brand: {
    name: string;
    instagramUrl: string;
    instagramHandle: string;
    description: string;
  };
  hero: {
    eyebrow: string;
    description: string;
    images: CoursePoster[];
  };
  courses: Course[];
  gallery?: {
    title: string;
    description: string;
    images: StudioImage[];
  };
  materials: {
    title: string;
    description: string;
    disclosure: string;
    amazonDisclosure: string;
    categories: MaterialCategory[];
    items: Material[];
  };
}
