import React from 'react';
import { useWishlist } from '@/contexts/WishlistContext';
import ScheduleValidationErrorDialog from '@/components/ScheduleValidationErrorDialog';

const GlobalScheduleValidation = () => {
	const { validationErrors, setValidationErrors } = useWishlist();

	return (
		<ScheduleValidationErrorDialog
			isOpen={validationErrors && validationErrors.length > 0}
			errors={validationErrors}
			onClose={() => setValidationErrors([])}
		/>
	);
};

export default GlobalScheduleValidation;