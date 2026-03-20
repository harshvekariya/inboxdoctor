'use client';

import { useState } from "react";
import Input, { type InputFieldProps } from "./Input";

interface PasswordInputProps extends InputFieldProps { }

const PasswordInput = (props: PasswordInputProps) => {
    const [visible, setVisible] = useState(false);
    return (<Input {...props} type={visible ? "text" : "password"} icon={visible ? "eye" : "eye-off"} onIconClick={() => setVisible(!visible)} />)
};

export default PasswordInput;