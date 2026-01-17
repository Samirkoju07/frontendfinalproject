'use client'
import React, { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useDispatch } from 'react-redux';
import { updateUserPaymentStatus } from '@/lib/features/authSlice'; // Import the new action
import apiClient from "@/lib/api"; // Your configured axios instance


const PaymentSuccess = () => {
    const searchParams = useSearchParams();
    const router = useRouter();
    const dispatch = useDispatch();
    const dataQuery = searchParams.get("data");

    const [decodedData, setDecodedData] = useState(null);
    const [status, setStatus] = useState("Verifying payment..."); // 'Verifying', 'Success', 'Error'
    const [error, setError] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false); // Added state to prevent duplicate submissions

    useEffect(() => {
        if (!dataQuery) {
            setError("No payment data received from eSewa.");
            setStatus("Error");
            return;
        }

        let parsedData;
        try {
            const base64Decoded = atob(dataQuery);
            parsedData = JSON.parse(base64Decoded);
            setDecodedData(parsedData);

            if (!parsedData.status || parsedData.status.toUpperCase() !== 'COMPLETE') {
                throw new Error(`eSewa payment status: ${parsedData.status || 'UNKNOWN'}`);
            }

        } catch (err) {
            setError("Invalid payment data received.");
            setStatus("Error");
            return; // Stop processing if data is invalid
        }

        const recordPayment = async (paymentData) => {
            if (isProcessing) {
                 console.log("Payment recording already in progress, skipping.");
                 return;
            }
            setIsProcessing(true); 
            setError(null); 

            try {
                const amountStringFromEsewa = paymentData.total_amount;
                const cleanedAmountString = amountStringFromEsewa.replace(/,/g, ''); 
                const numericAmount = parseFloat(cleanedAmountString); // Correctly parses to 2500.0

                if (isNaN(numericAmount)) {
                    throw new Error("Could not parse payment amount after cleaning.");
                }
                const backendPayload = {
                    transaction_uuid: paymentData.transaction_uuid,
                    total_amount: numericAmount,
                    transaction_code: paymentData.transaction_code, // eSewa's ref id
                    status: paymentData.status, // Should be 'COMPLETE'
                };

                const response = await apiClient.post('/payments/success', backendPayload);

                if (response.data.message.includes("success") || response.data.message.includes("already recorded")) {
                    dispatch(updateUserPaymentStatus(true));
                    setStatus("Success");
                } else {
                    throw new Error(response.data.message || "Backend confirmation failed.");
                }

            } catch (err) {
                setError(err.response?.data?.detail || err.message || "Failed to verify payment with server.");
                setStatus("Error");
                // Keep the user on this page to see the error
                setIsProcessing(false); // Allow retry on error if desired, or keep true
            }
        };

        if (parsedData && !isProcessing) { // Only call if data is parsed and not already processing
             recordPayment(parsedData);
        }

    // Added isProcessing to dependency array to prevent re-triggering if it changes
    }, [dataQuery, dispatch, router, isProcessing]);

    return (
        <div className="payment-container flex flex-col items-center justify-center min-h-[60vh] text-center p-5">
            {status === "Verifying" && (
                <>
                    {/* Optional: Add a spinner */}
                    <p className="text-xl font-semibold animate-pulse">Verifying your payment...</p>
                    <p className="text-gray-500 mt-2">Please wait.</p>
                </>
            )}

            {status === "Success" && decodedData && (
                <>
                    {/* <Image src="/check.png" alt="Success" width={80} height={80} className="mb-4"/> */}
                    <svg className="w-16 h-16 text-green-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    <p className="text-3xl font-bold text-green-600">Payment Successful!</p>
                    {/* Display the amount *after* cleaning and parsing */}
                    <p className="text-lg text-gray-700 mt-2">Amount Paid: <span className="font-semibold">NPR {decodedData.total_amount.replace(/,/g, '')}</span></p>
                    <p className="text-sm text-gray-500 mt-1">Transaction Code: {decodedData.transaction_code}</p>
                    <p className="mt-4">Your access has been updated. You can now access the 'Test' section.</p>
                    {/* Optional: Add a button to redirect */}
                    <button onClick={() => router.push('/')} className="mt-6 bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">Go to Homepage</button>
                </>
            )}

            {status === "Error" && (
                 <>
                    {/* <Image src="/cross.png" alt="Error" width={80} height={80} className="mb-4"/> */}
                    <svg className="w-16 h-16 text-red-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    <p className="text-3xl font-bold text-red-600">Payment Verification Failed</p>
                    <p className="text-lg text-red-700 mt-2">{error || "An unexpected error occurred."}</p>
                    <p className="mt-4">Please contact support if the amount was deducted from your account.</p>
                    {/* Optional: Link to contact page */}
                    <button onClick={() => router.push('/payment')} className="mt-6 bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded">Try Payment Again</button>
                 </>
            )}
        </div>
    );
};

export default PaymentSuccess;