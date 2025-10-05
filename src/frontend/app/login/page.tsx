import { ArrowRightIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import styles from '@/app/ui/home.module.css';
import Image from 'next/image';
import LoginForm from '@/app/ui/login-form';

export default function Page() {
  return <main>
    <LoginForm/>
  </main>;
}