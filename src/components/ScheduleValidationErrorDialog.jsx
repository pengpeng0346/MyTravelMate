import React from 'react';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogFooter,
	DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";

const ScheduleValidationErrorDialog = ({ isOpen, errors, onClose }) => {
	return (
		<Dialog open={isOpen} onOpenChange={onClose}>
			<DialogContent className="sm:max-w-md bg-white border-red-100">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-red-600 text-xl">
						❌ 일정 생성 불가능
					</DialogTitle>
					<DialogDescription className="text-gray-500 mt-1.5">
						다음 문제를 해결한 후 다시 시도해주세요.
					</DialogDescription>
				</DialogHeader>

				<div className="py-4">
					<div className="bg-red-50 border border-red-100 rounded-lg p-4">
						<div className="flex items-start gap-3">
							<AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
							<ul className="space-y-2.5 text-sm text-red-800">
								{errors && errors.map((error, index) => (
									<li key={index} className="flex items-start gap-2 leading-relaxed">
										<span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
										<span>{error}</span>
									</li>
								))}
							</ul>
						</div>
					</div>
				</div>

				<DialogFooter className="sm:justify-center">
					<Button
						onClick={onClose}
						variant="default"
						className="w-full bg-red-600 hover:bg-red-700 text-white"
					>
						닫기
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

export default ScheduleValidationErrorDialog;