'use client'
import React, { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import CryptoJS from "crypto-js";
import apiClient from "@/lib/api"; 
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '@/lib/features/authSlice'; 
import { useRouter } from 'next/navigation'; 

const Payment = () => {
    const router = useRouter();
    const isAuthenticated = useSelector(selectIsAuthenticated);

    const [paymentAmount, setPaymentAmount] = useState(null); // State for fetched amount
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    // Generate UUID once per component instance
    const [transactionUUID, setTransactionUUID] = useState(uuidv4());

    // Redirect if not logged in
    useEffect(() => {
        if (!isAuthenticated) {
            router.replace('/login?message=Please login to proceed with payment');
        }
    }, [isAuthenticated, router]);

    // Fetch payment amount from backend
    useEffect(() => {
        const fetchAmount = async () => {
            if (!isAuthenticated) return; // Don't fetch if not logged in

            setLoading(true);
            setError(null);
            try {
                const response = await apiClient.get('/settings/payment-amount');
                if (response.data && typeof response.data.value !== 'undefined') {
                     setPaymentAmount(response.data.value.toString());
                } else {
                     throw new Error("Payment amount not found in response.");
                }
            } catch (err) {
                setError(err.response?.data?.detail || err.message || "Could not load payment amount.");
            } finally {
                setLoading(false);
            }
        };

        fetchAmount();
    }, [isAuthenticated]);

    const generateSignature = (total_amount, transaction_uuid, product_code, secret) => {
        if (total_amount === null || total_amount === undefined || transaction_uuid === null || transaction_uuid === undefined || product_code === null || product_code === undefined || secret === null || secret === undefined) {
             return ""; 
        }

        const hashString = `total_amount=${total_amount},transaction_uuid=${transaction_uuid},product_code=${product_code}`;
        const hash = CryptoJS.HmacSHA256(hashString, secret);
        const signature = CryptoJS.enc.Base64.stringify(hash);
        return signature;
    };

    const product_code = "EPAYTEST"; 
    const secret = "8gBm/:&EnhH.1/q"; 

     useEffect(() => {
         if (paymentAmount !== null && transactionUUID && product_code && secret) {
             generateSignature(paymentAmount, transactionUUID, product_code, secret);
         }
     }, [paymentAmount, transactionUUID, product_code, secret]); // Regenerate if any dependency changes

     const [signature, setSignature] = useState("");

      useEffect(() => {
          if (paymentAmount !== null && transactionUUID && product_code && secret) {
              const generatedSig = generateSignature(paymentAmount, transactionUUID, product_code, secret);
              setSignature(generatedSig);
          }
      }, [paymentAmount, transactionUUID, product_code, secret]);


    // React Native logo placeholder URL - Used for the info box
    const reactNativeLogoUrl = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/React-icon.svg/2300px-React-icon.svg.png'; // Example placeholder


    if (!isAuthenticated) {
        // Optionally show a loading or redirecting message
        return <div className="text-center p-10">Redirecting to login...</div>;
    }

    if (loading) {
        return <div className="text-center p-10">Loading payment details...</div>;
    }

    if (error) {
        return <div className="text-center p-10 text-red-600">Error: {error}</div>;
    }

    // Check if paymentAmount is successfully loaded before rendering the form
    if (paymentAmount === null) {
         return <div className="text-center p-10">Payment amount could not be loaded.</div>;
    }


    return (
        <div className="min-h-screen bg-gray-100 flex flex-col items-center py-10">
            <style jsx>{`
                /* Custom style for the React Native logo size if needed */
                .react-native-logo {
                    width: 40px; /* Adjust size as needed */
                    height: 40px; /* Adjust size as needed */
                    object-fit: contain;
                }
            `}</style>

            {/* Payment Form */}
            <form
                action="https://rc-epay.esewa.com.np/api/epay/main/v2/form" // Use sandbox URL for testing
                method="POST"
                // Added mb-6 to add space before the info box
                className="max-w-md w-full p-6 bg-white rounded shadow-md mb-6"
            >
                <h1 className="text-2xl font-bold mb-6 text-center text-gray-800">Checkout</h1>

                {/* Display Amount (Read Only) */}
                <div className="mb-4">
                    <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="display_amount">
                        Amount to Pay (NPR)
                    </label>
                    <input
                        type="text"
                        id="display_amount"
                        className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-gray-100 cursor-not-allowed"
                        value={paymentAmount} // Display fetched amount
                        readOnly // Make it read-only
                        disabled // Indicate it's not editable
                    />
                </div>

                {/* Hidden fields for eSewa */}
                {/* Ensure these values match the ones used for signature generation */}
                {/* Only render these if signature is available */}
                 {signature && (
                     <>
                         <input type="hidden" name="amount" value={paymentAmount} />
                         <input type="hidden" name="tax_amount" value="0" />
                         <input type="hidden" name="total_amount" value={paymentAmount} />
                         <input type="hidden" name="transaction_uuid" value={transactionUUID} />
                         <input type="hidden" name="product_code" value={product_code} />
                         <input type="hidden" name="product_service_charge" value="0" />
                         <input type="hidden" name="product_delivery_charge" value="0" />
                         {/* Ensure NEXT_PUBLIC_BASE_URL is set in your environment variables */}
                         <input type="hidden" name="success_url" value={`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/paymentSuccess`} />
                         <input type="hidden" name="failure_url" value={`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/paymentFailure`} />
                         <input type="hidden" name="signed_field_names" value="total_amount,transaction_uuid,product_code" />
                         <input type="hidden" name="signature" value={signature} />
                     </>
                 )}


                {/* Optional: Add other fields if needed */}
                {/* ... other form fields */}

                <div className="flex items-center justify-center mt-6">
                    <button
                        className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-6 rounded focus:outline-none focus:shadow-outline disabled:opacity-50 disabled:cursor-not-allowed transition duration-200"
                        type="submit"
                        disabled={!signature || loading || error} // Disable if signature is missing, loading, or error
                    >
                        {loading ? 'Loading...' : error ? 'Error' : `Pay NPR ${paymentAmount} via E-Sewa`}
                    </button>
                </div>
                 {!signature && !loading && !error && paymentAmount !== null &&
                     <p className="text-red-500 text-xs italic text-center mt-2">
                         Could not generate payment signature. Please ensure all required data is available. Check console for details.
                     </p>
                 }
            </form>
            <div className="max-w-md w-full p-4 bg-blue-100 rounded shadow-md mt-4 flex items-center gap-4">
                <img src={reactNativeLogoUrl} alt="React Native Logo" className="react-native-logo flex-shrink-0" />

                <p className="text-blue-800 text-sm leading-relaxed">
                    Your exam will be in React Native. When you pay with the amount you can click on dowload below and login with this account, you can login there.
                </p>
            </div>

        </div>
    );
};

export default Payment;