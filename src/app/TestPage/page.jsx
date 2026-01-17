import React from 'react';

const TestPage = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-6">
      <div className="bg-white p-8 rounded-lg shadow-xl max-w-3xl w-full">

        <h1 className="text-3xl font-bold text-center text-gray-800 mb-8">Exam Instructions & Guidelines</h1>

        <div className="mb-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded">
          <p className="text-lg text-blue-800">
            <span className="font-semibold">Exam Platform:</span> Your exam will be conducted within a <span className="font-bold">React Native mobile application</span>.
          </p>
        </div>

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">What to Bring (and What NOT to Bring)</h2>
          <ul className="list-disc list-inside text-gray-600 space-y-2">
            <li>
              <span className="font-semibold">Allowed:</span> You only need to bring <span className="font-bold text-green-600">one mobile phone</span>.
            </li>
            <li>
              <span className="font-semibold">Not Allowed:</span> <span className="font-bold text-red-600">Smartwatches</span> and <span className="font-bold text-red-600">multiple mobile devices</span> are strictly prohibited in the exam section.
            </li>
          </ul>
        </div>

        <div className="mb-6 p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">Exam Location Rules</h2>
           <ul className="list-disc list-inside text-gray-600 space-y-2">
              <li>You must appear for the exam **only** within the designated <span className="font-bold">Exam Section</span> as per the official notice.</li>
              <li>You cannot begin the exam without physically being present in the Exam Section.</li>
              <li>Your IP Address will be tracked during the exam for verification purposes.</li>
           </ul>
        </div>

        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">Strict Proctoring & Prohibited Actions</h2>
          <p className="text-lg text-red-800 mb-4">
            <span className="font-bold">Strict Proctoring</span> measures are enforced <span className="underline">within the mobile app</span>.
          </p>
          <ul className="list-disc list-inside text-red-800 space-y-2 font-semibold">
            <li><span className="font-bold">DO NOT</span> try to switch tabs.</li>
            <li><span className="font-bold">DO NOT</span> attempt any other cheating methods.</li>
          </ul>
          <p className="text-lg text-red-800 mt-4 font-bold">
            As per the rules, any attempt to violate these proctoring measures will result in your immediate exclusion from the exam.
          </p>
        </div>

      </div>
    </div>
  );
};

export default TestPage;