
import React from 'react';

const ComingSoon: React.FC<{ pageName: string }> = ({ pageName }) => {
    return (
        <div className="p-8 flex items-center justify-center h-full">
            <div className="text-center">
                <h1 className="text-4xl font-bold text-gray-800">{pageName}</h1>
                <p className="mt-4 text-lg text-gray-500">This page is under construction. Check back soon!</p>
            </div>
        </div>
    );
};

export default ComingSoon;
   