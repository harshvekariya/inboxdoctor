'use client';

import clsx from "clsx";
import { type InputHTMLAttributes } from "react";
import { DynamicIcon, DynamicIconModule, type IconName } from 'lucide-react/dynamic';

export interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string,
    className?: string,
    icon?: IconName,
    inputParentClassName?: string,
    onIconClick?: () => void,
    iconClassName?: string,
    iconProps?: DynamicIconModule,
    iconPosition?: 'start' | 'end'
}

const Input = ({ label, className, inputParentClassName, icon, onIconClick, iconClassName, iconProps, iconPosition = 'end', ...props }: InputFieldProps) => {
    return (<div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {label}
        </label>
        <div className={clsx('relative', inputParentClassName)}>
            {icon && iconPosition === 'start' && (
                <div
                    className={clsx(
                        'absolute left-4 top-1/2 -translate-y-1/2 cursor-pointer',
                        iconClassName
                    )}
                    onClick={onIconClick}>
                    <DynamicIcon name={icon} {...iconProps} />
                </div>
            )}
            <input
                className={clsx("w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-gray-700", className)}
                {...props}
            />

            {icon && iconPosition === 'end' && (
                <div
                    className={clsx(
                        'absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer',
                        iconClassName
                    )}
                    onClick={onIconClick}>
                    <DynamicIcon name={icon} {...iconProps} />
                </div>
            )}
        </div>
    </div>)
}

export default Input;