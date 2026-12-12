import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { SCHOOL_LOGO_PATH } from '../data/schoolConstants';

interface SchoolCrestProps {
  sizeClass?: string;
  alt?: string;
}

export function SchoolCrest({
  sizeClass = 'w-11 h-11',
  alt = 'Shanti Hindi / Marathi Medium & High School Crest',
}: SchoolCrestProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden border-2 border-amber-500 bg-white shrink-0 flex items-center justify-center shadow-xs`}
    >
      {imgFailed ? (
        <div className="w-full h-full bg-[#0B1F3A] text-amber-400 flex items-center justify-center">
          <GraduationCap className="w-1/2 h-1/2" />
        </div>
      ) : (
        <img
          src={SCHOOL_LOGO_PATH}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-[50%_54%] scale-[1.36]"
        />
      )}
    </div>
  );
}
