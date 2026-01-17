import AuthInitializer from '@/components/AuthInitializer';
import './globals.css';
import ProviderWrapper from './ProviderWrapper';
import Navbar from '@/components/Navbar';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <ProviderWrapper>
          <Navbar />
          <main className="p-1">
            <AuthInitializer>
            {children}
            </AuthInitializer>
            
          </main>
          <footer className="bg-gray-200 text-center text-sm p-4">
            Online Exam Platform &copy; {new Date().getFullYear()}
          </footer>
        </ProviderWrapper>
      </body>
    </html>
  );
}