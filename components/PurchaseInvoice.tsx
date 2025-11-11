import React, { useState } from 'react';
import type { Purchase } from '../types';
// FIX: Update Timestamp import for Firebase v8 compatibility.
import { PrinterIcon, ArrowDownTrayIcon, LogoIcon } from './Icons';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface PurchaseInvoiceProps {
    purchase: Purchase;
}

const PurchaseInvoice: React.FC<PurchaseInvoiceProps> = ({ purchase }) => {
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

    const handlePrint = () => {
        window.print();
    };

    const handleDownloadPdf = () => {
        const input = document.getElementById('printable-invoice');
        if (input) {
            setIsGeneratingPdf(true);
            html2canvas(input, { scale: 2.5 })
                .then((canvas) => {
                    const imgData = canvas.toDataURL('image/png');
                    const pdf = new jsPDF('p', 'mm', 'a4');
                    const pdfWidth = pdf.internal.pageSize.getWidth();
                    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                    pdf.save(`purchase-invoice-${purchase.purchaseInvoiceNumber}.pdf`);
                })
                .finally(() => {
                    setIsGeneratingPdf(false);
                });
        }
    };
    
    const unitPrice = purchase.loadQuantity > 0 ? purchase.amount / purchase.loadQuantity : 0;

    return (
        <div>
            <div id="printable-invoice" className="bg-white text-black p-8 font-sans">
                <header className="flex justify-between items-start pb-6 border-b-2 border-gray-200">
                    <div className="flex items-center gap-4">
                        <LogoIcon />
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">LorryMS Inc.</h1>
                            <p className="text-sm text-gray-500">123 Transport Lane, Cityville, ST 12345</p>
                            <p className="text-sm text-gray-500">contact@lorryms.com</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <h2 className="text-4xl font-extrabold uppercase text-gray-700">Purchase Invoice</h2>
                        <p className="text-sm text-gray-500 mt-1"># {purchase.purchaseInvoiceNumber}</p>
                    </div>
                </header>

                <section className="flex justify-between mt-8">
                    <div>
                        <h3 className="text-sm font-semibold uppercase text-gray-500">Bill From</h3>
                        <p className="font-bold text-lg text-gray-800 mt-1">{purchase.supplierName}</p>
                    </div>
                    <div className="text-right">
                         <div className="mb-2">
                             <p className="text-sm font-semibold uppercase text-gray-500">Date of Issue</p>
                             <p className="font-medium text-gray-800">{(purchase.date as any).toDate().toLocaleDateString()}</p>
                         </div>
                    </div>
                </section>

                <section className="mt-10">
                    <table className="w-full text-left">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="p-3 text-sm font-semibold uppercase text-gray-600">Description</th>
                                <th className="p-3 text-sm font-semibold uppercase text-gray-600 text-center">Qty</th>
                                <th className="p-3 text-sm font-semibold uppercase text-gray-600 text-right">Unit Price</th>
                                <th className="p-3 text-sm font-semibold uppercase text-gray-600 text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="border-b border-gray-200">
                                <td className="p-3 align-top">
                                    <p className="font-medium text-gray-800">{purchase.materialType} Load</p>
                                    <p className="text-xs text-gray-500">Vehicle: {purchase.vehicleRegNumber} | Driver: {purchase.driverName}</p>
                                </td>
                                <td className="p-3 text-center align-top">{purchase.loadQuantity} tons</td>
                                <td className="p-3 text-right align-top">₹{unitPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                                <td className="p-3 text-right align-top">₹{purchase.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            </tr>
                        </tbody>
                    </table>
                </section>

                <section className="flex justify-end mt-6">
                    <div className="w-full max-w-sm">
                        <div className="flex justify-between text-gray-700">
                            <p>Subtotal</p>
                            <p>₹{purchase.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                        </div>
                        <div className="flex justify-between text-gray-700 mt-2">
                            <p>Tax (0%)</p>
                            <p>₹0.00</p>
                        </div>
                        <div className="mt-4 pt-4 border-t-2 border-gray-200">
                            <div className="flex justify-between font-bold text-xl text-gray-800">
                                <p>Total</p>
                                <p>₹{purchase.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                            </div>
                        </div>
                    </div>
                </section>

                <footer className="mt-12 pt-6 border-t-2 border-gray-200 text-sm text-gray-500 text-center">
                    <p>This document is a record of a purchase transaction.</p>
                </footer>
            </div>

            <div className="mt-6 flex justify-end gap-4 no-print">
                 <button
                    onClick={handleDownloadPdf}
                    disabled={isGeneratingPdf}
                    className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
                >
                    <ArrowDownTrayIcon />
                    {isGeneratingPdf ? 'Generating...' : 'Download PDF'}
                </button>
                <button
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover]"
                >
                    <PrinterIcon />
                    Print Invoice
                </button>
            </div>
        </div>
    );
};

export default PurchaseInvoice;
