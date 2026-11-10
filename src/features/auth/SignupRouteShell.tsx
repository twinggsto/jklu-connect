import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/Card';
import { GraduationCap, Sparkles } from 'lucide-react';
import { StudentSignUpForm } from './StudentSignUpForm';
import { AlumniSignUpForm } from './AlumniSignUpForm';

export const SignupRouteShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'student' | 'alumni'>('student');

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-xl">
        <Card variant="default" className="shadow-[0_1px_2px_rgba(15,23,42,0.04)] border border-zinc-200/80 bg-white">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-2">
              <img
                src="/images/jklu-emblem.png"
                alt="JK Lakshmipat University Emblem"
                className="h-14 w-auto object-contain"
              />
            </div>
            <CardTitle className="text-2xl font-heading font-bold text-zinc-900 tracking-tight">Join JKLU CONNECT</CardTitle>
            <CardDescription className="text-xs text-zinc-500 font-sans">
              Create your Student or Alumni profile using your university identity
            </CardDescription>

            {/* Role Choice */}
            <div className="mt-4 text-left">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5 font-heading text-center">
                I am joining as:
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl font-sans">
                <button
                  type="button"
                  onClick={() => setActiveTab('student')}
                  className={`py-2 px-3 rounded-lg text-xs font-heading font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'student'
                    ? 'bg-white text-[#D94E28] shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Student Registration</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('alumni')}
                className={`py-2 px-3 rounded-lg text-xs font-heading font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'alumni'
                    ? 'bg-white text-[#0036A1] shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <GraduationCap className="w-4 h-4" strokeWidth={1.75} />
                <span>Alumni Registration</span>
              </button>
            </div>
          </div>
        </CardHeader>

          <CardContent className="p-0">
            {activeTab === 'student' ? <StudentSignUpForm /> : <AlumniSignUpForm />}
          </CardContent>

          <CardFooter className="flex flex-col gap-2 text-center text-xs text-zinc-500 border-t border-zinc-100 pt-4 font-sans">
            <div>
              Already have an account?{' '}
              <Link to="/login" className="text-[#D94E28] font-semibold hover:underline">
                Sign In
              </Link>
            </div>
            <div>
              <Link to="/" className="text-zinc-400 hover:text-zinc-600">
                ← Back to Homepage
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default SignupRouteShell;
